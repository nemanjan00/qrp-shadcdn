// Everything the docs site shows, read from the repository: the registry's
// item specs (tools/registry catalog) for components, examples, blocks and
// templates; the components' header comments and type declarations; the
// demo page's demos; and the markdown pages in docs/.
import { readFile, readdir, stat } from "node:fs/promises";
import { join, basename } from "node:path";
import catalog from "../../../registry/src/catalog/index.js";
import entries from "../../../registry/src/entries/index.js";
import api from "../api/index.js";
import { render as renderMarkdown } from "../markdown/index.js";
import DESCRIPTIONS from "./descriptions.js";

const DEMO_DIR = "demo/demos";
// bin/stats.js keeps the published numbers in docs/*.md inside these markers.
const STATS_MARKER = /<!-- \/?stats(?::[\w-]+)? -->/g;
// `import { … } from "@nemanjan00/qrp-shadcdn/reui"` or `…/reui/<name>`.
const REUI_IMPORT = /import\s*\{([^}]*)\}\s*from\s*"@nemanjan00\/qrp-shadcdn\/reui(?:\/[a-z0-9-]+)?"/g;
// demo/demos names that are not a component's title.
const DEMO_SLUGS = { "Promise dialogs": "prompt", "Input OTP": "input-otp" };
const FRAMES = "tools/shadcn-blocks/frames.json";

// Block categories grouped the way ReUI's block catalog groups its families.
const BLOCK_GROUPS = [
	{ slug: "application", title: "Application", match: /^(sidebar|authentication|dashboard|card|dialog|empty-state|event-calendar|filter-sidebar|flow|form|gantt|kanban-board|list|navbar|onboarding|profile|rich-text-editor|schedule|settings|sheet|stats|timeline|whiteboard|wizard|calendar)$/ },
	{ slug: "data-grid", title: "Data Grid", match: /^data-grid-/ },
	{ slug: "charts", title: "Charts", match: /^charts/ },
	{ slug: "ai", title: "AI & Agents", match: /^(agent-activity|ai-chat|ai-usage)$/ },
	{ slug: "solutions", title: "Solutions", match: /^solution-/ },
	{ slug: "ecommerce", title: "eCommerce", match: /^(category-card|checkout|compare|coupon|product-card|product-detail|product-grid|receipt|review|shop-hero|shopping-cart|wishlist)$/ },
	{ slug: "marketing", title: "Marketing", match: /^(blog|comparison|contact|cta|faq|hero|how-it-works|pricing)$/ },
	{ slug: "other", title: "Other", match: /./ }
];
const WORDS = { ai: "AI", faq: "FAQ", cta: "CTA", crm: "CRM", ops: "Ops", otp: "OTP", dev: "Dev", ui: "UI" };
const BLOCK_PREFIXES = /^(solution|data-grid)-/;

// docs/ pages: [file, url slug, sidebar title]; optional ones appear when their file exists.
const DOC_PAGES = [
	{ file: "docs/introduction.md", slug: "", title: "Introduction" },
	{ file: "docs/tutorial.md", slug: "tutorial", title: "Tutorial" },
	{ file: "docs/get-started.md", slug: "get-started", title: "Get Started" },
	{ file: "docs/styling.md", slug: "styling", title: "Styling" },
	{ file: "docs/registry.md", slug: "registry", title: "Registry" },
	{ file: "docs/mcp.md", slug: "mcp", title: "MCP Server", placeholder: true },
	{ file: "docs/agent-skills.md", slug: "agent-skills", title: "Agent Skills", optional: true },
	{ file: "docs/llms.md", slug: "llms-txt", title: "llms.txt" },
	{ file: "CHANGELOG.md", slug: "changelog", title: "Changelog" },
	{ file: "docs/credits.md", slug: "credits", title: "Credits" }
];

// Stock items that are an opt-in part of another component: listed under it.
const STOCK_PARTS = { "form-inputs": "form" };

const MCP_PLACEHOLDER = [
	"---",
	"title: MCP Server",
	"description: Connect a coding agent to the qrp-shadcdn registry over MCP.",
	"---",
	"",
	"# MCP Server",
	"",
	"An MCP server for the qrp-shadcdn registry is in the works. Until it lands, agents can",
	"read [llms.txt](/llms.txt), [llms-full.txt](/llms-full.txt) and the `.md` twin of every page,",
	"and install with `npx shadcn@latest add @qrp/<name>` (see [Registry](/docs/registry/))."
].join("\n");

/** "input-otp" → "Input OTP". */
export const titleOf = (slug) => slug.split("-").map((word) => WORDS[word] || word.replace(/^\w/, (char) => char.toUpperCase())).join(" ");

const exists = (path) => stat(path).then(() => true, () => false);
const read = (root, path) => readFile(join(root, path), "utf8");
const familyOf = (name) => name.replace(/^c-/, "").replace(/-\d+$/, "");
const numberOf = (name) => Number((name.match(/-(\d+)$/) || [0, 0])[1]);
const firstSentence = (text) => {
	const match = String(text || "").match(/^[\s\S]*?[.!?](?=\s|$)/);
	return (match ? match[0] : String(text || "")).trim();
};

/** An example's source as users get it: without the converter's @generated note. */
export const cleanSource = (code) => code.replace(/^\/\/ @generated[^\n]*\n/m, "");

// --- component header comments -------------------------------------------------

const LIST_LINE = /^\s*([-*]|\d+[.)])\s+/;

/**
 * A component file's header comment as markdown: prose stays prose,
 * indented code becomes fenced code, the path prefix, bare links and the
 * port credit are dropped (the page says those itself).
 * @param {string} code
 * @returns {{markdown: string, summary: string}}
 */
export const headerDoc = (code) => {
	const block = code.match(/^\/\*\*([\s\S]*?)\*\//);
	if(!block) {
		return { markdown: "", summary: "" };
	}
	const lines = block[1].split("\n")
		.map((line) => line.replace(/^\s?\*( |$)/, "").replace(/\s+$/, ""))
		.filter((line) => !/^\s*https?:\/\/\S+\s*$/.test(line) && !/^\s*Ported from ReUI/.test(line))
		.map((line, index) => (index < 2 ? line.replace(/^(?:components|reui)\/[\w.-]+\.js\s+[—-]\s+/, "") : line));

	const out = [];
	let code_ = [];
	let inList = false;
	const flush = () => {
		if(!code_.length) {
			return;
		}
		const indent = Math.min(...code_.filter((line) => line.trim()).map((line) => line.match(/^\s*/)[0].length));
		const body = code_.map((line) => line.slice(indent));
		while(body.length && !body[body.length - 1].trim()) {
			body.pop();
		}
		out.push("```js", ...body, "```");
		code_ = [];
	};
	lines.forEach((line) => {
		const indented = /^\s{2,}\S/.test(line);
		if(!line.trim()) {
			if(code_.length) {
				code_.push("");
				return;
			}
			inList = false;
			out.push("");
			return;
		}
		if(LIST_LINE.test(line) && !code_.length) {
			inList = true;
			out.push(line.trim().replace(/^\*\s/, "- "));
			return;
		}
		if(indented && (inList || (!code_.length && out.length && /^- /.test(out[out.length - 1])))) {
			out.push(`  ${line.trim()}`);
			return;
		}
		if(indented) {
			code_.push(line);
			return;
		}
		flush();
		inList = false;
		out.push(line);
	});
	flush();
	const markdown = out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
	const prose = markdown.split("\n\n")[0].replace(/\n/g, " ");
	const summary = firstSentence(prose.replace(/^[\w ]+?:\s+/, "").replace(/^\w/, (char) => char.toUpperCase()));
	return { markdown, summary };
};

// --- demos ---------------------------------------------------------------------

/** Every demo of the demo page: its name, file, component slug and source. */
const loadDemos = (root) => readdir(join(root, DEMO_DIR))
	.then((files) => Promise.all(files.filter((file) => file.endsWith(".js") && file !== "registry.js").sort().map((file) => read(root, `${DEMO_DIR}/${file}`).then((code) => {
		const lines = code.split("\n");
		const starts = lines.map((line, index) => (/^demo\("/.test(line) ? index : -1)).filter((index) => index >= 0);
		return starts.map((start, position) => {
			const end = position + 1 < starts.length ? starts[position + 1] : lines.length;
			const name = lines[start].match(/^demo\("([^"]+)"/)[1];
			const body = lines.slice(start, end).join("\n").replace(/\s+$/, "");
			return {
				name,
				file: `${DEMO_DIR}/${file}`,
				slug: DEMO_SLUGS[name] || name.toLowerCase().replace(/\s+/g, "-"),
				source: body
			};
		});
	}))))
	.then((groups) => groups.flat());

// --- components ------------------------------------------------------------------

const loadApi = (root) => Promise.all([
	read(root, "index.d.ts"),
	read(root, "components/file-upload.d.ts").catch(() => ""),
	readdir(join(root, "reui")).then((files) => Promise.all(files.filter((file) => file.endsWith(".d.ts")).sort().map((file) => read(root, `reui/${file}`))))
]).then(([main, upload, reui]) => ({
	stock: api.merge(api.parse(main), api.parse(upload)),
	reui: api.merge(...reui.map((text) => api.parse(text)))
}));

const componentOf = (root, item, apis) => {
	const source = item.files[0].source;
	const reui = source.startsWith("reui/");
	const slug = basename(source, ".js");
	// A ReUI primitive is imported from its own entry; a helper with none
	// (code-block-highlight) from the primitive that re-exports it.
	const own = reui ? entries.primitives(root).find((entry) => entry.file === source) : null;
	return read(root, source).then((code) => {
		const host = reui && !own ? api.exportsOf(code).map((name) => entries.exportMap(root).get(name)).find(Boolean) : null;
		const entry = reui ? (own ? own.specifier : host || entries.REUI) : entries.PACKAGE;
		const doc = headerDoc(code);
		const reference = api.reference(reui ? apis.reui : apis.stock, api.exportsOf(code));
		const description = DESCRIPTIONS[item.name] || (reui ? doc.summary : DESCRIPTIONS[slug]) || doc.summary || item.description;
		return {
			name: item.name,
			slug,
			reui,
			title: titleOf(slug),
			entry,
			// Optional peer dependencies its entry reaches (date-fns for Gantt…).
			peers: reui ? entries.peersOf(root, source) : [],
			description,
			about: doc.markdown,
			api: reference,
			exports: reference.declared.length ? reference.declared : api.exportsOf(code),
			files: item.files.map((one) => one.source),
			url: `/docs/components/${item.name}/`,
			examples: [],
			demo: null
		};
	});
};

// --- examples ----------------------------------------------------------------------

const exampleOf = (root, item) => read(root, item.files[0].source).then((code) => {
	const family = familyOf(item.name);
	const meta = item.meta || {};
	return {
		name: item.name,
		family,
		number: numberOf(item.name),
		label: meta.label || titleOf(item.name),
		title: item.title,
		description: item.description || item.title,
		source: cleanSource(code),
		file: item.files[0].source,
		usesReui: Array.from(code.matchAll(REUI_IMPORT)).length > 0,
		reuiImports: Array.from(code.matchAll(REUI_IMPORT)).flatMap((match) => match[1].split(",").map((part) => part.trim())),
		url: `/patterns/${family}/${item.name}/`
	};
});

/** Which component page an example belongs on (ReUI's Alert/Badge vs the stock ones). */
const ownerOf = (example, byName) => {
	const pascal = example.family.split("-").map((word) => word.replace(/^\w/, (char) => char.toUpperCase())).join("");
	const reuiName = catalog.REUI_COLLISIONS.includes(example.family) ? `reui-${example.family}` : example.family;
	if(catalog.REUI_COLLISIONS.includes(example.family) && example.reuiImports.includes(pascal)) {
		return byName.get(reuiName);
	}
	return byName.get(example.family);
};

// --- blocks and templates -------------------------------------------------------------

const groupOf = (category) => BLOCK_GROUPS.find((group) => group.match.test(category));

const blockOf = (item, frames) => {
	const category = (item.categories || ["other"])[0];
	const group = groupOf(category);
	const entry = item.files.find((one) => one.type === "registry:block") || item.files[item.files.length - 1];
	const frame = frames.find((one) => new RegExp(one.match).test(item.name)) || null;
	return {
		name: item.name,
		title: item.title,
		description: item.description || "",
		category,
		categoryTitle: titleOf(category.replace(BLOCK_PREFIXES, "")),
		group: group.slug,
		groupTitle: group.title,
		categories: item.categories || [],
		source: (item.meta || {}).source || "qrp-shadcdn",
		license: (item.meta || {}).license || "",
		upstream: (item.meta || {}).upstream || "",
		files: item.files.map((one) => ({ source: one.source, target: one.target })),
		entry: entry.source,
		frame,
		url: `/blocks/${group.slug}/${category}/${item.name}/`
	};
};

const templateOf = (root, item) => {
	const folder = item.meta.path;
	const slug = basename(folder);
	return Promise.all([
		read(root, `${folder}/template.json`).then((body) => JSON.parse(body), () => ({})),
		read(root, `${folder}/src/main.js`).catch(() => "")
	]).then(([info, main]) => ({
		name: item.name,
		slug,
		title: item.title,
		description: item.description,
		categories: (item.categories || []).filter((category) => category !== "template"),
		blocks: (item.registryDependencies || []).filter((name) => !/^@qrp\/|^lucide-icon$|^qrp-setup$/.test(name)),
		screenshot: info.screenshot || item.meta.screenshot,
		download: `/templates/${slug}.zip`,
		entry: `${folder}/src/main.js`,
		main,
		url: `/templates/${slug}/`,
		demo: `/templates/${slug}/demo/`
	}));
};

// --- docs pages ------------------------------------------------------------------------

const loadDocs = (root) => Promise.all(DOC_PAGES.map((page) => exists(join(root, page.file)).then((found) => {
	if(!found && page.optional) {
		return null;
	}
	if(!found && !page.placeholder) {
		throw new Error(`docs page ${page.file} is missing`);
	}
	const body = found ? read(root, page.file) : Promise.resolve(MCP_PLACEHOLDER);
	return body.then((source) => {
		const markdown = source.replace(STATS_MARKER, "");
		const rendered = renderMarkdown(markdown);
		return Object.assign({}, page, { markdown, description: rendered.description, url: page.slug ? `/docs/${page.slug}/` : "/docs/" });
	});
}))).then((pages) => pages.filter(Boolean));

/**
 * Loads the whole site model.
 * @param {string} root the repository
 * @returns {Promise<object>} components, families, examples, demos, blocks, blockGroups, templates, docs, pkg
 */
export const load = (root) => Promise.all([
	catalog.load(root),
	loadApi(root),
	loadDemos(root),
	read(root, FRAMES).then((body) => JSON.parse(body), () => []),
	loadDocs(root),
	read(root, "package.json").then((body) => JSON.parse(body))
]).then(([items, apis, demos, frames, docs, pkg]) => {
	const ui = items.filter((item) => item.type === "registry:ui");
	const exampleSpecs = items.filter((item) => item.type === "registry:block" && /^c-/.test(item.name));
	const blockSpecs = items.filter((item) => item.type === "registry:block" && !/^c-/.test(item.name));
	const templateSpecs = items.filter((item) => item.meta && item.meta.kind === "template");

	return Promise.all([
		Promise.all(ui.map((item) => componentOf(root, item, apis))),
		Promise.all(exampleSpecs.map((item) => exampleOf(root, item))),
		Promise.all(templateSpecs.map((item) => templateOf(root, item)))
	]).then(([components, examples, templates]) => {
		const byName = new Map(components.map((component) => [component.name, component]));
		const sorted = examples.slice().sort((a, b) => a.family.localeCompare(b.family) || a.number - b.number);

		sorted.forEach((example) => {
			const owner = ownerOf(example, byName);
			if(owner) {
				owner.examples.push(example);
				Object.assign(example, { component: owner.name });
			}
		});
		demos.forEach((demo) => {
			const owner = byName.get(demo.slug);
			if(owner && !owner.demo) {
				Object.assign(owner, { demo: Object.assign(demo, { id: `demo-${owner.name}` }) });
			}
		});

		const families = Array.from(new Set(sorted.map((example) => example.family))).map((family) => {
			const list = sorted.filter((example) => example.family === family);
			const owners = list.map((example) => example.component).filter(Boolean);
			const main = owners.sort((a, b) => owners.filter((one) => one === b).length - owners.filter((one) => one === a).length)[0];
			const component = byName.get(main) || null;
			return {
				slug: family,
				title: titleOf(family),
				examples: list,
				component,
				description: component ? component.description : "",
				url: `/patterns/${family}/`
			};
		});

		const blocks = blockSpecs.map((item) => blockOf(item, frames)).sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
		const blockGroups = BLOCK_GROUPS.map((group) => {
			const inGroup = blocks.filter((block) => block.group === group.slug);
			const categories = Array.from(new Set(inGroup.map((block) => block.category))).sort().map((category) => ({
				slug: category,
				title: titleOf(category.replace(BLOCK_PREFIXES, "")),
				group: group.slug,
				groupTitle: group.title,
				blocks: inGroup.filter((block) => block.category === category),
				url: `/blocks/${group.slug}/${category}/`
			}));
			return { slug: group.slug, title: group.title, categories, count: inGroup.length, url: `/blocks/#${group.slug}` };
		}).filter((group) => group.count);

		// Helper items that belong to a primitive (code-block-highlight, data-grid-cell-selection)
		// keep their page but are listed under their primitive, not beside it.
		components.forEach((component) => {
			const reuiParent = component.reui && !component.examples.length
				? components.find((other) => other !== component && other.reui && component.slug.startsWith(`${other.slug}-`))
				: null;
			const parent = reuiParent || (!component.reui && STOCK_PARTS[component.name] ? byName.get(STOCK_PARTS[component.name]) : null);
			if(parent) {
				Object.assign(component, { partOf: parent.name });
				parent.parts = (parent.parts || []).concat([component.name]);
			}
		});
		const componentList = components.slice().sort((a, b) => a.title.localeCompare(b.title) || Number(a.reui) - Number(b.reui));

		return {
			pkg,
			components: componentList,
			examples: sorted,
			families,
			demos,
			blocks,
			blockGroups,
			templates,
			docs
		};
	});
});

export default { load, titleOf, headerDoc, cleanSource };
