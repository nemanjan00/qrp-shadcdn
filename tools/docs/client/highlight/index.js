// A small syntax highlighter shared by the docs build (code in markdown) and
// the browser (sources fetched from the registry). It colours comments,
// strings, numbers, keywords and calls; the colours live in tools/docs/css.

const KEYWORDS = new Set([
	"as", "async", "await", "break", "case", "catch", "class", "const", "continue", "default", "delete", "do",
	"else", "export", "extends", "false", "finally", "for", "from", "function", "if", "import", "in", "instanceof",
	"interface", "let", "new", "null", "of", "return", "super", "switch", "this", "throw", "true", "try", "type",
	"typeof", "undefined", "var", "void", "while", "yield", "readonly", "keyof", "declare"
]);

const SCRIPT = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\[\s\S])*`)|(\b\d[\d_.]*\b)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/g;
const SHELL = /(#[^\n]*)|("(?:[^"\\\n]|\\.)*"|'[^'\n]*')|(\B--?[\w-]+)|(^|\n)(\s*)(npx|npm|pnpm|yarn|bun|node|cd|git|curl)\b/g;
const STYLE = /(\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|(@[\w-]+)|(--[\w-]+)/g;
const MARKUP = /(<!--[\s\S]*?-->)|("(?:[^"\n])*")|(<\/?[\w-]+)/g;

const LANGS = {
	js: "script", javascript: "script", mjs: "script", ts: "script", typescript: "script", jsx: "script", tsx: "script", json: "script", jsonc: "script",
	bash: "shell", sh: "shell", shell: "shell", console: "shell", zsh: "shell", yaml: "shell", yml: "shell", toml: "shell",
	css: "style", scss: "style",
	html: "markup", xml: "markup", svg: "markup"
};

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" };
const esc = (text) => text.replace(/[&<>"]/g, (char) => ENTITIES[char]);
const span = (kind, text) => `<span class="tok-${kind}">${esc(text)}</span>`;

const script = (match, comment, string, number, call, word) => {
	if(comment) {
		return span("c", comment);
	}
	if(string) {
		return span("s", string);
	}
	if(number) {
		return span("n", number);
	}
	if(call) {
		return KEYWORDS.has(call) ? span("k", call) : span("f", call);
	}
	return KEYWORDS.has(word) ? span("k", word) : esc(word);
};

const shell = (match, comment, string, flag, lead, indent, command) => {
	if(comment) {
		return span("c", comment);
	}
	if(string) {
		return span("s", string);
	}
	if(flag) {
		return span("n", flag);
	}
	return `${esc(lead || "")}${esc(indent || "")}${span("f", command)}`;
};

const style = (match, comment, string, at, variable) => {
	if(comment) {
		return span("c", comment);
	}
	if(string) {
		return span("s", string);
	}
	if(at) {
		return span("k", at);
	}
	return span("n", variable);
};

const markup = (match, comment, string, tag) => {
	if(comment) {
		return span("c", comment);
	}
	if(string) {
		return span("s", string);
	}
	return span("k", tag);
};

// The regexes above match every token they colour; whatever lies between two
// matches is escaped by `between()`.
const between = (code, pattern, render) => {
	const out = [];
	let last = 0;
	code.replace(pattern, (...args) => {
		const match = args[0];
		const at = args[args.length - 2];
		out.push(esc(code.slice(last, at)), render(...args.slice(0, -2)));
		last = at + match.length;
		return match;
	});
	out.push(esc(code.slice(last)));
	return out.join("");
};

const RENDER = { script, shell, style, markup };
const PATTERN = { script: SCRIPT, shell: SHELL, style: STYLE, markup: MARKUP };

/**
 * Highlighted HTML for a piece of source.
 * @param {string} code
 * @param {string} [lang] js, ts, json, bash, css, html… (anything else is escaped only)
 * @returns {string}
 */
export const highlight = (code, lang) => {
	const kind = LANGS[String(lang || "").toLowerCase()];
	if(!kind) {
		return esc(code);
	}
	const pattern = new RegExp(PATTERN[kind].source, "g");
	return between(code, pattern, RENDER[kind]);
};

export default highlight;
