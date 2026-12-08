// The markdown the docs pages are written in, rendered to HTML: front
// matter, headings (with ids for the table of contents), paragraphs, fenced
// code (highlighted), lists (nested by indentation), block quotes, tables,
// rules and the usual inline marks. Enough for docs/*.md, CHANGELOG.md and
// the markdown the page builders generate — not a CommonMark implementation.
import { esc, h } from "../html/index.js";
import { highlight } from "../../client/highlight/index.js";

const FENCE = /^(\s*)(```|~~~)\s*([\w+-]*)(.*)$/;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const RULE = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const TABLE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const QUOTE = /^\s*>\s?(.*)$/;
const FRONT = /^---\n([\s\S]*?)\n---\n?/;

/** URL-safe id of a heading's text. */
export const slugify = (text) => String(text)
	.replace(/<[^>]+>/g, "")
	.replace(/&[a-z]+;|&#\d+;/g, "")
	.toLowerCase()
	.replace(/[`*_~]/g, "")
	.replace(/[^\w\s-]/g, "")
	.trim()
	.replace(/\s+/g, "-");

/**
 * Splits `---` front matter (flat `key: value` lines) from the body.
 * @param {string} source
 * @returns {{data: object, body: string}}
 */
export const frontMatter = (source) => {
	const match = source.match(FRONT);
	if(!match) {
		return { data: {}, body: source };
	}
	const data = match[1].split("\n").reduce((all, line) => {
		const pair = line.match(/^([\w-]+):\s*(.*)$/);
		if(!pair) {
			return all;
		}
		return Object.assign(all, { [pair[1]]: pair[2].replace(/^["']|["']$/g, "") });
	}, {});
	return { data, body: source.slice(match[0].length) };
};

// --- inline ------------------------------------------------------------------

const inlineText = (text, link) => esc(text)
	.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (match, alt, src) => `<img src="${link(src)}" alt="${alt}" loading="lazy">`)
	.replace(/\[([^\]]+)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (match, label, href) => {
		const target = link(href.replace(/&amp;/g, "&"));
		const external = /^https?:/.test(target) ? " target=\"_blank\" rel=\"noopener\"" : "";
		return `<a href="${esc(target)}"${external}>${label}</a>`;
	})
	.replace(/&lt;(https?:\/\/[^\s&]+)&gt;/g, (match, url) => `<a href="${url}" target="_blank" rel="noopener">${url}</a>`)
	.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
	.replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
	.replace(/(^|[\s(])_([^_\s][^_]*)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
	.replace(/~~([^~]+)~~/g, "<del>$1</del>");

/**
 * Inline markdown to HTML: code spans first (their content is literal), the
 * rest escaped and marked up.
 * @param {string} text
 * @param {(href: string) => string} [link] rewrites link targets
 */
export const inline = (text, link = (href) => href) => text
	.split(/(`+[^`]+?`+)/g)
	.map((piece, index) => (index % 2 ? h("code", null, esc(piece.replace(/^`+\s?|\s?`+$/g, ""))) : inlineText(piece, link)))
	.join("");

// --- blocks ------------------------------------------------------------------

const indentOf = (line) => line.match(/^\s*/)[0].replace(/\t/g, "    ").length;

const dedent = (lines, by) => lines.map((line) => {
	const expanded = line.replace(/^\t/, "    ");
	return expanded.slice(Math.min(by, indentOf(expanded)));
});

/** A fenced code block, highlighted, with a copy button the client wires up. */
export const codeBlock = (code, lang, title) => h("figure", { class: "code-block", "data-code": "" },
	h("figcaption", { class: "code-head" },
		h("span", { class: "code-lang" }, esc(title || lang || "text")),
		h("button", { type: "button", class: "code-copy", "data-copy": "", "aria-label": "Copy code" }, "Copy")),
	h("pre", null, h("code", { class: lang ? `language-${lang}` : null }, highlight(code, lang))));

const splitRow = (line) => line.trim()
	.replace(/^\|/, "")
	.replace(/\|$/, "")
	.split(/(?<!\\)\|/)
	.map((cell) => cell.trim().replace(/\\\|/g, "|"));

const alignOf = (cell) => {
	if(/^:-+:$/.test(cell)) {
		return "center";
	}
	if(/-+:$/.test(cell)) {
		return "right";
	}
	return null;
};

const table = (lines, link) => {
	const head = splitRow(lines[0]);
	const aligns = splitRow(lines[1]).map(alignOf);
	const rows = lines.slice(2).map(splitRow);
	const cell = (tag, text, index) => h(tag, { style: aligns[index] ? `text-align:${aligns[index]}` : null }, inline(text, link));
	return h("div", { class: "table-wrap" }, h("table", null,
		h("thead", null, h("tr", null, head.map((text, index) => cell("th", text, index)))),
		h("tbody", null, rows.map((row) => h("tr", null, row.map((text, index) => cell("td", text, index)))))));
};

/**
 * Renders markdown blocks.
 * @param {string[]} lines
 * @param {object} context link rewriter and the collected headings
 * @returns {string}
 */
const blocks = (lines, context) => {
	const out = [];
	let index = 0;

	const isBlockStart = (line) => FENCE.test(line) || HEADING.test(line) || RULE.test(line) || LIST_ITEM.test(line) || QUOTE.test(line) || /^\s*\|/.test(line);

	while(index < lines.length) {
		const line = lines[index];

		if(!line.trim()) {
			index += 1;
			continue;
		}

		const fence = line.match(FENCE);
		if(fence) {
			const close = fence[2];
			const indent = fence[1].length;
			const body = [];
			index += 1;
			while(index < lines.length && !lines[index].trim().startsWith(close)) {
				body.push(lines[index]);
				index += 1;
			}
			index += 1;
			const title = (fence[4].match(/title="([^"]+)"/) || [])[1];
			out.push(codeBlock(dedent(body, indent).join("\n"), fence[3], title));
			continue;
		}

		const heading = line.match(HEADING);
		if(heading) {
			const level = heading[1].length;
			const html = inline(heading[2], context.link);
			const id = context.uniqueId(slugify(html));
			context.headings.push({ level, id, text: html.replace(/<[^>]+>/g, "") });
			out.push(h(`h${level}`, { id }, level > 1 ? h("a", { href: `#${id}`, class: "anchor" }, html) : html));
			index += 1;
			continue;
		}

		if(RULE.test(line)) {
			out.push("<hr>");
			index += 1;
			continue;
		}

		if(/^\s*\|/.test(line) && lines[index + 1] && TABLE_RULE.test(lines[index + 1])) {
			const rows = [];
			while(index < lines.length && /^\s*\|/.test(lines[index])) {
				rows.push(lines[index]);
				index += 1;
			}
			out.push(table(rows, context.link));
			continue;
		}

		if(QUOTE.test(line)) {
			const body = [];
			while(index < lines.length && QUOTE.test(lines[index])) {
				body.push(lines[index].match(QUOTE)[1]);
				index += 1;
			}
			out.push(h("blockquote", null, blocks(body, context)));
			continue;
		}

		const item = line.match(LIST_ITEM);
		if(item) {
			const base = indentOf(line);
			const ordered = /\d/.test(item[2]);
			const items = [];
			while(index < lines.length) {
				const current = lines[index];
				const marker = current.match(LIST_ITEM);
				if(marker && indentOf(current) === base) {
					items.push({ lines: [marker[3]], indent: base + marker[2].length + 1 });
					index += 1;
					continue;
				}
				if(!current.trim()) {
					const next = lines[index + 1];
					if(next !== undefined && next.trim() && indentOf(next) > base) {
						items[items.length - 1].lines.push("");
						index += 1;
						continue;
					}
					break;
				}
				if(indentOf(current) > base) {
					items[items.length - 1].lines.push(dedent([current], items[items.length - 1].indent)[0]);
					index += 1;
					continue;
				}
				if(!isBlockStart(current) && items.length) {
					// a lazy continuation line of the last item's paragraph
					items[items.length - 1].lines.push(current.trim());
					index += 1;
					continue;
				}
				break;
			}
			const rendered = items.map((entry) => {
				const body = blocks(entry.lines, context);
				const tight = entry.lines.filter((text) => !text.trim()).length === 0;
				return h("li", null, tight ? body.replace(/^<p>([\s\S]*?)<\/p>/, "$1") : body);
			});
			out.push(h(ordered ? "ol" : "ul", null, rendered));
			continue;
		}

		const paragraph = [];
		while(index < lines.length && lines[index].trim() && (!paragraph.length || !isBlockStart(lines[index]))) {
			paragraph.push(lines[index].trim());
			index += 1;
		}
		out.push(h("p", null, inline(paragraph.join("\n"), context.link)));
	}

	return out.join("\n");
};

/**
 * Markdown to HTML.
 * @param {string} source markdown (front matter is stripped)
 * @param {object} [options]
 * @param {(href: string) => string} [options.link] rewrites link and image targets
 * @param {Set<string>} [options.ids] ids already used on the page
 * @returns {{html: string, headings: {level: number, id: string, text: string}[], data: object, title: string, description: string}}
 */
export const render = (source, options = {}) => {
	const parsed = frontMatter(source.replace(/\r\n/g, "\n"));
	const used = options.ids || new Set();
	const context = {
		link: options.link || ((href) => href),
		headings: [],
		uniqueId: (id) => {
			const base = id || "section";
			let candidate = base;
			let count = 1;
			while(used.has(candidate)) {
				count += 1;
				candidate = `${base}-${count}`;
			}
			used.add(candidate);
			return candidate;
		}
	};
	const html = blocks(parsed.body.split("\n"), context);
	const first = context.headings.find((heading) => heading.level === 1);
	const paragraph = (parsed.body.split(/\n\s*\n/).find((chunk) => chunk.trim() && !/^\s*(#|```|\||[-*]\s|>|<)/.test(chunk)) || "").replace(/\s+/g, " ").trim();
	return {
		html,
		headings: context.headings,
		data: parsed.data,
		title: parsed.data.title || (first ? first.text : ""),
		description: parsed.data.description || paragraph.replace(/[`*_]|\[([^\]]+)\]\([^)]+\)/g, "$1")
	};
};

export default { render, inline, slugify, frontMatter, codeBlock };
