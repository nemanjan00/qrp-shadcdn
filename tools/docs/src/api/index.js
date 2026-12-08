// API reference from the package's type declarations (index.d.ts,
// reui/<name>.d.ts): which exports a component file has, their declared
// signatures, and the props interfaces those signatures name — as markdown,
// so the page and its .md twin say the same thing.

// Types every component shares; documented once in Get started, not per page.
const SHARED = new Set([
	"QsComponent", "BaseProps", "MaybeThunk", "ClassValue", "Controllable", "Props", "Renderable",
	"Element", "HTMLElement", "HTMLButtonElement", "HTMLInputElement", "HTMLDivElement", "Record", "Partial", "Array",
	"Promise", "Date", "Function", "Event", "MouseEvent", "KeyboardEvent", "Node", "Omit", "Pick"
]);
const MAX_DEPTH = 2;

// --- scanning ----------------------------------------------------------------

/**
 * Splits declaration source into top-level statements, each with the JSDoc
 * comment right above it.
 * @param {string} text
 * @returns {{text: string, doc: string}[]}
 */
const statements = (text) => {
	const out = [];
	let index = 0;
	let doc = "";

	const skipString = (at) => {
		const quote = text[at];
		let cursor = at + 1;
		while(cursor < text.length && text[cursor] !== quote) {
			cursor += text[cursor] === "\\" ? 2 : 1;
		}
		return cursor + 1;
	};

	while(index < text.length) {
		const rest = text.slice(index);
		const space = rest.match(/^\s+/);
		if(space) {
			index += space[0].length;
			continue;
		}
		if(rest.startsWith("/**")) {
			const end = text.indexOf("*/", index);
			doc = text.slice(index + 3, end);
			index = end + 2;
			continue;
		}
		if(rest.startsWith("/*")) {
			index = text.indexOf("*/", index) + 2;
			continue;
		}
		if(rest.startsWith("//")) {
			const end = text.indexOf("\n", index);
			index = end === -1 ? text.length : end + 1;
			continue;
		}

		const start = index;
		const head = rest.slice(0, 200);
		const blockStatement = /^(export\s+)?(declare\s+)?(interface|namespace|module|enum)\b/.test(head);
		let depth = 0;
		let cursor = index;
		let done = false;
		while(cursor < text.length && !done) {
			const char = text[cursor];
			if(char === "\"" || char === "'" || char === "`") {
				cursor = skipString(cursor);
				continue;
			}
			if(char === "/" && text[cursor + 1] === "*") {
				cursor = text.indexOf("*/", cursor) + 2;
				continue;
			}
			if(char === "/" && text[cursor + 1] === "/") {
				const end = text.indexOf("\n", cursor);
				cursor = end === -1 ? text.length : end;
				continue;
			}
			if("({[".includes(char)) {
				depth += 1;
			} else if(")}]".includes(char)) {
				depth -= 1;
				if(depth === 0 && char === "}" && blockStatement) {
					done = true;
				}
			} else if(char === ";" && depth === 0) {
				done = true;
			}
			cursor += 1;
		}
		out.push({ text: text.slice(start, cursor).trim(), doc: cleanDoc(doc) });
		doc = "";
		index = cursor;
	}
	return out;
};

/** A JSDoc body as plain text (tags dropped). */
const cleanDoc = (doc) => doc.split("\n")
	.map((line) => line.replace(/^\s*\*\s?/, ""))
	.filter((line) => !/^@\w+/.test(line.trim()))
	.join("\n")
	.trim();

/** Members of an interface body: `name?: type;` with the doc above each. */
const members = (body) => statements(body)
	.map((entry) => {
		const text = entry.text.replace(/;$/, "").trim();
		const property = text.match(/^(readonly\s+)?(["']?[\w$-]+["']?|\[[^\]]+\])(\?)?\s*:\s*([\s\S]+)$/);
		if(property) {
			return { name: property[2], optional: Boolean(property[3]), type: property[4].replace(/\s+/g, " ").trim(), doc: entry.doc };
		}
		const method = text.match(/^([\w$]+)(\?)?\s*(<[^(]*>)?\(([\s\S]*)$/);
		if(method) {
			return { name: method[1], optional: Boolean(method[2]), type: `(${method[4]}`.replace(/\s+/g, " ").trim(), doc: entry.doc };
		}
		return null;
	})
	.filter(Boolean);

/**
 * Parses a declaration file.
 * @param {string} text
 * @returns {{decls: Map<string, {text: string, doc: string}[]>, interfaces: Map<string, object>, types: Map<string, {text: string, doc: string}>}}
 */
export const parse = (text) => {
	const decls = new Map();
	const interfaces = new Map();
	const types = new Map();

	statements(text).forEach((entry) => {
		const source = entry.text;
		const iface = source.match(/^(?:export\s+)?(?:declare\s+)?interface\s+([\w$]+)(<[^{]*?>)?\s*(?:extends\s+([^{]+))?\{([\s\S]*)\}$/);
		if(iface) {
			interfaces.set(iface[1], {
				name: iface[1],
				doc: entry.doc,
				extends: iface[3] ? iface[3].trim() : "",
				members: members(iface[4])
			});
			return;
		}
		const alias = source.match(/^(?:export\s+)?(?:declare\s+)?type\s+([\w$]+)/);
		if(alias) {
			types.set(alias[1], { text: source, doc: entry.doc });
			return;
		}
		const decl = source.match(/^export\s+(?:declare\s+)?(?:const|function|let)\s+([\w$]+)/);
		if(decl) {
			decls.set(decl[1], (decls.get(decl[1]) || []).concat([{ text: source, doc: entry.doc }]));
		}
	});

	return { decls, interfaces, types };
};

/** Merges several parsed files; later files win on name clashes. */
export const merge = (...parsed) => parsed.reduce((all, one) => ({
	decls: new Map([...all.decls, ...one.decls]),
	interfaces: new Map([...all.interfaces, ...one.interfaces]),
	types: new Map([...all.types, ...one.types])
}), { decls: new Map(), interfaces: new Map(), types: new Map() });

/**
 * The names a JS module exports (`export const`, `export function`,
 * `export { a, b as c }`).
 * @param {string} code
 * @returns {string[]}
 */
export const exportsOf = (code) => {
	const direct = [...code.matchAll(/^export\s+(?:const|function|let|class)\s+([\w$]+)/gm)].map((match) => match[1]);
	const listed = [...code.matchAll(/^export\s*\{([^}]+)\}/gm)]
		.flatMap((match) => match[1].split(","))
		.map((part) => part.trim().split(/\s+as\s+/).pop())
		.filter((name) => name && name !== "default");
	return Array.from(new Set(direct.concat(listed)));
};

// --- markdown ----------------------------------------------------------------

const cell = (text) => String(text || "").replace(/\|/g, "\\|").replace(/\n+/g, " ");

const referencedNames = (text) => Array.from(new Set((text.match(/\b[A-Z][\w$]*\b/g) || []).filter((name) => !SHARED.has(name))));

/** Interfaces and aliases a set of declarations reaches, breadth first. */
const reach = (api, texts) => {
	const seen = new Set();
	const order = [];
	const visit = (sources, depth) => {
		if(depth > MAX_DEPTH) {
			return;
		}
		const next = [];
		sources.forEach((source) => referencedNames(source).forEach((name) => {
			if(seen.has(name) || (!api.interfaces.has(name) && !api.types.has(name))) {
				return;
			}
			seen.add(name);
			order.push(name);
			if(api.interfaces.has(name)) {
				const iface = api.interfaces.get(name);
				next.push(iface.extends, ...iface.members.map((member) => member.type));
			}
		}));
		if(next.length) {
			visit(next, depth + 1);
		}
	};
	visit(texts, 0);
	return order;
};

const interfaceMarkdown = (iface) => {
	const lines = [`#### ${iface.name}`, ""];
	if(iface.doc) {
		lines.push(iface.doc, "");
	}
	if(iface.extends) {
		lines.push(`Extends \`${iface.extends}\`.`, "");
	}
	if(!iface.members.length) {
		return lines.join("\n");
	}
	lines.push("| Prop | Type | Description |", "| :-- | :-- | :-- |");
	iface.members.forEach((member) => {
		const name = `\`${member.name}${member.optional ? "?" : ""}\``;
		lines.push(`| ${name} | \`${cell(member.type)}\` | ${cell(member.doc) || "-"} |`);
	});
	lines.push("");
	return lines.join("\n");
};

/**
 * The API reference of one module, as markdown: its exports' declarations,
 * then a props table per interface they reach.
 * @param {object} api parsed declarations (parse/merge)
 * @param {string[]} names the module's exports
 * @returns {{markdown: string, declared: string[], dts: string}}
 */
export const reference = (api, names) => {
	const declared = names.filter((name) => api.decls.has(name));
	if(!declared.length) {
		return { markdown: "", declared, dts: "" };
	}
	const declTexts = declared.flatMap((name) => api.decls.get(name).map((entry) => entry.text));
	const reached = reach(api, declTexts);
	const dts = reached.map((name) => (api.interfaces.has(name) ? null : api.types.get(name).text)).filter(Boolean)
		.concat(declared.flatMap((name) => api.decls.get(name).map((entry) => (entry.doc ? `/** ${entry.doc.replace(/\n/g, " ")} */\n` : "") + entry.text)))
		.join("\n");
	const tables = reached.filter((name) => api.interfaces.has(name)).map((name) => interfaceMarkdown(api.interfaces.get(name)));
	const exportsTable = ["| Export | Declaration |", "| :-- | :-- |"]
		.concat(declared.map((name) => {
			const first = api.decls.get(name)[0];
			const signature = first.text.replace(/^export\s+(declare\s+)?/, "").replace(/\s+/g, " ").replace(/;$/, "");
			const short = signature.length > 160 ? `${signature.slice(0, 157)}…` : signature;
			return `| \`${name}\` | \`${cell(short)}\` |`;
		}));
	const markdown = ["### Exports", "", exportsTable.join("\n"), ""]
		.concat(tables.length ? ["### Props", "", tables.join("\n")] : [])
		.join("\n");
	return { markdown, declared, dts };
};

export default { parse, merge, exportsOf, reference };
