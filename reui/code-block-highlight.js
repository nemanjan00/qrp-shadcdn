/**
 * reui/code-block-highlight.js — the framework-free half of CodeBlock: line
 * specs, markdown fences, ANSI and unified-diff parsing, and the lazy shiki
 * highlighter that turns source into the renderer's line shape.
 * Ported from ReUI (https://reui.io/docs/components/code-block, MIT, Keenthemes).
 *
 * shiki is an optional peer dependency: it is only imported (lazily, per
 * grammar and theme) when a block actually highlights.
 */

/**
 * A STATIC map, never a template import: bundlers would otherwise pull every
 * grammar in. Each entry is its own lazy chunk; add a line to add a language.
 */
export const codeBlockLanguages = {
	bash: () => import("shiki/langs/bash.mjs"),
	c: () => import("shiki/langs/c.mjs"),
	cpp: () => import("shiki/langs/cpp.mjs"),
	csharp: () => import("shiki/langs/csharp.mjs"),
	css: () => import("shiki/langs/css.mjs"),
	diff: () => import("shiki/langs/diff.mjs"),
	docker: () => import("shiki/langs/docker.mjs"),
	go: () => import("shiki/langs/go.mjs"),
	graphql: () => import("shiki/langs/graphql.mjs"),
	html: () => import("shiki/langs/html.mjs"),
	java: () => import("shiki/langs/java.mjs"),
	javascript: () => import("shiki/langs/javascript.mjs"),
	json: () => import("shiki/langs/json.mjs"),
	jsx: () => import("shiki/langs/jsx.mjs"),
	kotlin: () => import("shiki/langs/kotlin.mjs"),
	markdown: () => import("shiki/langs/markdown.mjs"),
	php: () => import("shiki/langs/php.mjs"),
	python: () => import("shiki/langs/python.mjs"),
	ruby: () => import("shiki/langs/ruby.mjs"),
	rust: () => import("shiki/langs/rust.mjs"),
	scss: () => import("shiki/langs/scss.mjs"),
	shell: () => import("shiki/langs/shellscript.mjs"),
	sql: () => import("shiki/langs/sql.mjs"),
	swift: () => import("shiki/langs/swift.mjs"),
	toml: () => import("shiki/langs/toml.mjs"),
	tsx: () => import("shiki/langs/tsx.mjs"),
	typescript: () => import("shiki/langs/typescript.mjs"),
	vue: () => import("shiki/langs/vue.mjs"),
	yaml: () => import("shiki/langs/yaml.mjs")
};

/** Spellings a consumer is likely to pass, mapped onto the map above. */
const LANGUAGE_ALIASES = {
	"c++": "cpp",
	"c#": "csharp",
	cs: "csharp",
	dockerfile: "docker",
	htm: "html",
	js: "javascript",
	jsonc: "json",
	md: "markdown",
	mdx: "markdown",
	py: "python",
	rb: "ruby",
	rs: "rust",
	sh: "shell",
	shellscript: "shell",
	ts: "typescript",
	yml: "yaml",
	zsh: "shell"
};

export const codeBlockThemes = {
	"github-light": () => import("shiki/themes/github-light.mjs"),
	"github-dark": () => import("shiki/themes/github-dark.mjs"),
	/**
	 * Design-token theming: every token colour becomes a `var(--code-token-*)`
	 * reference, so the palette lives in the consumer's stylesheet. Pass as
	 * BOTH sides.
	 */
	"css-variables": () => import("shiki/core").then((shiki) => shiki.createCssVariablesTheme({
		name: "css-variables",
		variablePrefix: "--code-",
		fontStyle: true
	}))
};

export const DEFAULT_CODE_BLOCK_THEMES = { light: "github-light", dark: "github-dark" };

/**
 * Resolves an alias and reports whether the grammar is actually available.
 *
 * @param {string} [language]
 * @returns {string|undefined}
 */
export const resolveCodeBlockLanguage = (language) => {
	if(!language) {
		return undefined;
	}

	const normalized = String(language).trim().toLowerCase();
	const resolved = LANGUAGE_ALIASES[normalized] || normalized;

	return Object.prototype.hasOwnProperty.call(codeBlockLanguages, resolved) ? resolved : undefined;
};

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => from + index);

/**
 * Turns `[2, 3]` or `"2-4,7"` into a set of source line numbers. Total: bad
 * input yields an empty set rather than throwing.
 *
 * @param {number[]|string} [spec]
 * @returns {Set<number>}
 */
export const parseLineSpec = (spec) => {
	if(!spec) {
		return new Set();
	}

	if(Array.isArray(spec)) {
		return new Set(spec.filter((value) => Number.isInteger(value) && value > 0));
	}

	return new Set(String(spec).split(",").map((part) => part.trim()).filter(Boolean).flatMap((part) => {
		const match = part.match(/^(\d+)\s*-\s*(\d+)$/);

		if(match) {
			const start = Number(match[1]);
			const end = Number(match[2]);

			return start > 0 && end >= start ? range(start, end) : [];
		}

		if(/^\d+$/.test(part) && Number(part) > 0) {
			return [Number(part)];
		}

		return [];
	}));
};

/** Normalises line endings so every downstream offset is LF-based. */
export const normalizeCode = (code) => String(code).replace(/\r\n?/g, "\n");

const indexesOf = (text, word) => {
	const found = [];
	const step = (from) => {
		const at = text.indexOf(word, from);

		if(at !== -1) {
			found.push(at);
			step(at + word.length);
		}
	};

	step(0);

	return found;
};

/**
 * Character ranges for `highlightedWords`, as shiki `decorations`. A match
 * overlapping an earlier one is dropped (shiki rejects overlaps).
 *
 * @param {string} code
 * @param {Array<string|{word: string, lines?: number[]|string}>} [words]
 * @returns {Array<{start: number, end: number, properties: {class: string}}>}
 */
export const buildWordDecorations = (code, words) => {
	if(!words || !words.length) {
		return [];
	}

	const lineStarts = [0].concat(Array.from(code).flatMap((char, index) => (char === "\n" ? [index + 1] : [])));
	const lineAt = (offset) => lineStarts.filter((start) => start <= offset).length;

	return words.reduce((taken, entry) => {
		const word = typeof entry === "string" ? entry : entry && entry.word;

		if(!word) {
			return taken;
		}

		const limit = typeof entry === "string" ? null : parseLineSpec(entry.lines);

		return indexesOf(code, word).reduce((acc, from) => {
			const to = from + word.length;
			const withinLimit = !limit || limit.size === 0 || limit.has(lineAt(from));
			const overlaps = acc.some((r) => from < r.end && to > r.start);

			return withinLimit && !overlaps ? acc.concat([{ start: from, end: to, properties: { class: "cb-word" } }]) : acc;
		}, taken);
	}, []).sort((a, b) => a.start - b.start);
};

/** Strips `[!code ...]` notation comments from a copy payload. */
export const stripNotationComments = (code) => String(code)
	.split("\n")
	.map((line) => line.replace(/\s*(?:\/\/|#|--|;|%|<!--|\/\*)\s*\[!code[^\]]*\]\s*(?:-->|\*\/)?\s*$/, ""))
	.join("\n");

/**
 * Plain, unhighlighted lines: one token per line, no colour. Both the
 * `highlight: false` renderer and the first paint of a stream.
 *
 * @param {string} code
 * @param {number} [startLine]
 */
export const toPlainLines = (code, startLine = 1) => normalizeCode(code)
	.split("\n")
	.map((text, index) => ({
		tokens: text ? [{ content: text }] : [],
		number: startLine + index,
		text
	}));

/**
 * Pulls `code` and `language` out of a markdown renderer's `pre` props.
 * Children may be strings, numbers, arrays, DOM nodes or `{ props }` objects.
 *
 * @param {{children?: *, className?: string}} props
 * @returns {{code: string, language?: string}}
 */
export const markdownCodeProps = (props) => {
	const languageOf = (value) => {
		const match = typeof value === "string" ? value.match(/(?:^|\s)language-([\w+#-]+)/) : null;

		return match ? match[1] : undefined;
	};
	const walk = (node) => {
		if(node === null || node === undefined || node === false) {
			return { code: "", language: undefined };
		}

		if(typeof node === "string" || typeof node === "number") {
			return { code: String(node), language: undefined };
		}

		if(Array.isArray(node)) {
			return node.map(walk).reduce((acc, part) => ({ code: acc.code + part.code, language: acc.language || part.language }), { code: "", language: undefined });
		}

		if(typeof Node !== "undefined" && node instanceof Node) {
			const own = node.nodeType === 1 ? languageOf(node.getAttribute("class")) : undefined;
			const inner = node.nodeType === 1 && node.querySelector("[class*=language-]");

			return { code: node.textContent || "", language: own || (inner ? languageOf(inner.getAttribute("class")) : undefined) };
		}

		if(typeof node === "object" && node.props) {
			const inner = walk(node.props.children);

			return { code: inner.code, language: languageOf(node.props.className) || inner.language };
		}

		return { code: "", language: undefined };
	};
	const result = walk(props.children);

	return { code: result.code.replace(/\n$/, ""), language: languageOf(props.className) || result.language };
};

/**
 * Splits markdown into prose and fenced code. An unterminated trailing fence
 * comes back as a code part flagged `open` (the streaming case).
 *
 * @param {string} markdown
 * @returns {Array<{type: "text"|"code", content: string, language?: string, open: boolean}>}
 */
export const markdownFences = (markdown) => {
	const initial = { parts: [], inFence: false, opener: "", language: undefined, buffer: [] };
	const flushText = (acc) => {
		const text = acc.buffer.join("\n").trim();

		return text ? acc.parts.concat([{ type: "text", content: text, open: false }]) : acc.parts;
	};
	const flushCode = (acc, open) => acc.parts.concat([{ type: "code", content: acc.buffer.join("\n"), language: acc.language, open }]);

	const final = String(markdown).split("\n").reduce((acc, line) => {
		const fence = line.match(/^\s*(`{3,}|~{3,})([\w+#-]*)\s*$/);

		if(fence && !acc.inFence) {
			return { parts: flushText(acc), inFence: true, opener: fence[1], language: fence[2] || undefined, buffer: [] };
		}

		if(fence && acc.inFence && fence[1][0] === acc.opener[0] && fence[1].length >= acc.opener.length && !fence[2]) {
			return { parts: flushCode(acc, false), inFence: false, opener: "", language: undefined, buffer: [] };
		}

		return Object.assign({}, acc, { buffer: acc.buffer.concat([line]) });
	}, initial);

	return final.inFence ? flushCode(final, true) : flushText(final);
};

/* ------------------------------------------------------------------ engine */

const engine = {
	highlighter: null,
	languages: new Set(),
	themes: new Set(),
	warned: new Set(),
	documents: new Map()
};

const MAX_TRACKED_DOCUMENTS = 24;

/**
 * One highlighter per page, on the JavaScript regex engine (oniguruma needs
 * WebAssembly, which forces `wasm-unsafe-eval` into every consumer's CSP).
 */
const loadHighlighter = () => {
	if(!engine.highlighter) {
		engine.highlighter = Promise.all([import("shiki/core"), import("shiki/engine/javascript")])
			.then(([core, javascript]) => core.createHighlighterCore({
				themes: [],
				langs: [],
				engine: javascript.createJavaScriptRegexEngine({ forgiving: true })
			}));
	}

	return engine.highlighter;
};

/** Themes register per name, on demand; an unknown one falls back on its side. */
const ensureTheme = (highlighter, name, side) => {
	const known = Object.prototype.hasOwnProperty.call(codeBlockThemes, name);
	const resolved = known ? name : DEFAULT_CODE_BLOCK_THEMES[side];

	if(!known && !engine.warned.has(name)) {
		engine.warned.add(name);
		console.warn(`[code-block] Unknown theme "${name}" - falling back to "${resolved}". Register it in codeBlockThemes to use it.`);
	}

	if(engine.themes.has(resolved)) {
		return Promise.resolve(resolved);
	}

	return codeBlockThemes[resolved]()
		.then((theme) => highlighter.loadTheme(theme.default || theme))
		.then(() => {
			engine.themes.add(resolved);
			return resolved;
		});
};

const ensureLanguage = (highlighter, language) => {
	if(engine.languages.has(language) || !codeBlockLanguages[language]) {
		return Promise.resolve();
	}

	return codeBlockLanguages[language]()
		.then((grammar) => highlighter.loadLanguage(grammar.default || grammar))
		.then(() => {
			engine.languages.add(language);
		});
};

const FONT_STYLE_BY_DECLARATION = {
	"font-style:italic": "italic",
	"font-weight:bold": "bold",
	"text-decoration:underline": "underline"
};

/** Splits shiki's inline `style` string into the fields a token carries. */
const readTokenStyle = (style) => {
	if(typeof style !== "string") {
		return {};
	}

	return style.split(";").map((declaration) => declaration.trim()).filter((declaration) => declaration.includes(":")).reduce((out, declaration) => {
		const separator = declaration.indexOf(":");
		const property = declaration.slice(0, separator).trim();
		const value = declaration.slice(separator + 1).trim();

		if(property === "color") {
			return Object.assign(out, { color: value });
		}

		if(property === "--shiki-dark") {
			return Object.assign(out, { colorDark: value });
		}

		const fontStyle = FONT_STYLE_BY_DECLARATION[`${property}:${value}`];

		return fontStyle ? Object.assign(out, { fontStyle }) : out;
	}, {});
};

/** shiki emits raw `class` (string or array), not hast's `className`. */
const classListOf = (node) => {
	const value = node.properties ? (node.properties.class || node.properties.className) : undefined;

	if(Array.isArray(value)) {
		return value.map(String);
	}

	if(typeof value === "string") {
		return value.split(/\s+/).filter(Boolean);
	}

	return [];
};

/** Maps the classes shiki transformers put on a line onto line state. */
const stateFromClasses = (classes) => {
	const diff = classes.includes("diff") && (classes.includes("add") ? "add" : (classes.includes("remove") ? "remove" : undefined));
	const level = ["error", "warning", "info"].filter((name) => classes.includes(name)).pop();
	const state = Object.assign({},
		classes.includes("highlighted") ? { highlighted: true } : {},
		classes.includes("focused") ? { focused: true } : {},
		diff ? { diff } : {},
		level ? { level } : {});

	return Object.keys(state).length ? state : undefined;
};

const collectTokens = (node, inWord) => (node.children || []).flatMap((child) => {
	if(child.type === "text") {
		if(!child.value) {
			return [];
		}

		return [inWord ? { content: child.value, word: true } : { content: child.value }];
	}

	if(child.type !== "element") {
		return [];
	}

	const childInWord = inWord || classListOf(child).includes("cb-word");
	const style = readTokenStyle(child.properties && child.properties.style);
	const hasStyle = Boolean(style.color || style.colorDark || style.fontStyle);
	const onlyText = (child.children || []).every((grandChild) => grandChild.type === "text");

	if(hasStyle && onlyText) {
		const content = (child.children || []).map((c) => c.value || "").join("");

		return content ? [Object.assign({ content }, style, childInWord ? { word: true } : {})] : [];
	}

	return collectTokens(child, childInWord);
});

const findCodeElement = (root) => {
	if(root.type === "element" && root.tagName === "code") {
		return root;
	}

	return (root.children || []).reduce((found, child) => found || findCodeElement(child), undefined);
};

const sameLine = (a, b) => a.number === b.number &&
	a.text === b.text &&
	a.tokens.length === b.tokens.length &&
	JSON.stringify(a.state || null) === JSON.stringify(b.state || null) &&
	a.tokens.every((left, index) => {
		const right = b.tokens[index];

		return left.content === right.content &&
			left.color === right.color &&
			left.colorDark === right.colorDark &&
			left.fontStyle === right.fontStyle &&
			left.word === right.word;
	});

/**
 * Swaps fresh lines for the previous pass's objects where nothing changed, so
 * a renderer keyed on line identity rebuilds only what a streamed chunk moved.
 */
const reuseUnchangedLines = (key, next) => {
	const previous = engine.documents.get(key);
	const reused = previous ? next.map((line, index) => (previous[index] && sameLine(previous[index], line) ? previous[index] : line)) : next;

	engine.documents.delete(key);
	engine.documents.set(key, reused);

	if(engine.documents.size > MAX_TRACKED_DOCUMENTS) {
		engine.documents.delete(engine.documents.keys().next().value);
	}

	return reused;
};

/** Props win over transformer classes, as in ReUI. */
const applyPropState = (lines, options) => {
	const highlighted = parseLineSpec(options.highlightedLines);
	const focused = parseLineSpec(options.focusedLines);
	const added = parseLineSpec(options.diff && options.diff.added);
	const removed = parseLineSpec(options.diff && options.diff.removed);
	const levels = {
		error: parseLineSpec(options.lineLevels && options.lineLevels.error),
		warning: parseLineSpec(options.lineLevels && options.lineLevels.warning),
		info: parseLineSpec(options.lineLevels && options.lineLevels.info)
	};

	return lines.map((line, index) => {
		const source = index + 1;
		const diff = (added.has(source) && "add") || (removed.has(source) && "remove") || (line.state && line.state.diff);
		const level = ["error", "warning", "info"].filter((name) => levels[name].has(source)).pop() || (line.state && line.state.level);
		const state = Object.assign({}, line.state,
			highlighted.has(source) ? { highlighted: true } : {},
			focused.has(source) ? { focused: true } : {},
			diff ? { diff } : {},
			level ? { level } : {});

		return Object.assign({}, line, { state: Object.keys(state).length ? state : undefined });
	});
};

/**
 * Highlights `code` into the renderer's line shape, through `codeToHast` so
 * consumer transformers run and their line classes land in `line.state`.
 * Never rejects: a missing grammar or a throwing transformer yields plain lines.
 *
 * @param {string} code
 * @param {object} [options]
 * @param {string} [options.language]
 * @param {{light: string, dark: string}} [options.themes]
 * @param {object[]} [options.transformers] shiki transformers
 * @param {number} [options.startLine]
 * @param {string} [options.instanceKey] separates same-signature blocks in the reuse cache
 * @param {number[]|string} [options.highlightedLines]
 * @param {Array} [options.highlightedWords]
 * @param {number[]|string} [options.focusedLines]
 * @param {{added?: number[]|string, removed?: number[]|string}} [options.diff]
 * @param {{error?: *, warning?: *, info?: *}} [options.lineLevels]
 * @returns {Promise<object[]>}
 */
export const highlightCode = (code, options = {}) => {
	const source = normalizeCode(code);
	const startLine = options.startLine || 1;
	const language = resolveCodeBlockLanguage(options.language);

	if(!language) {
		return Promise.resolve(toPlainLines(source, startLine));
	}

	const themes = options.themes || DEFAULT_CODE_BLOCK_THEMES;
	const transformers = options.transformers || [];
	const signature = JSON.stringify([
		options.instanceKey || null,
		language,
		themes,
		startLine,
		options.highlightedLines || null,
		options.highlightedWords || null,
		options.focusedLines || null,
		options.diff || null,
		options.lineLevels || null,
		transformers.length
	]);

	return loadHighlighter()
		.then((highlighter) => Promise.all([
			ensureTheme(highlighter, themes.light, "light"),
			ensureTheme(highlighter, themes.dark, "dark"),
			ensureLanguage(highlighter, language)
		]).then(([light, dark]) => highlighter.codeToHast(source, Object.assign({
			lang: language,
			themes: { light, dark },
			defaultColor: "light",
			cssVariablePrefix: "--shiki-",
			decorations: buildWordDecorations(source, options.highlightedWords)
		}, transformers.length ? { transformers } : {}))))
		.then((root) => {
			const codeElement = findCodeElement(root);
			const lines = codeElement
				? (codeElement.children || []).filter((child) => child.type === "element").map((child, index) => {
					const tokens = collectTokens(child, false);

					return {
						tokens,
						number: startLine + index,
						text: tokens.map((token) => token.content).join(""),
						state: stateFromClasses(classListOf(child))
					};
				})
				: [];

			if(!lines.length) {
				return toPlainLines(source, startLine);
			}

			return reuseUnchangedLines(signature, applyPropState(lines, options));
		})
		.catch(() => toPlainLines(source, startLine));
};

/** Test seam: drops the singleton and every cached document. */
export const resetCodeBlockHighlighter = () => {
	engine.highlighter = null;
	engine.languages.clear();
	engine.themes.clear();
	engine.documents.clear();
};

/* -------------------------------------------------------------------- ANSI */

const ANSI_SLOTS = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white", "bright-black", "bright-red", "bright-green", "bright-yellow", "bright-blue", "bright-magenta", "bright-cyan", "bright-white"];
const ANSI_LIGHT = ["#3f3f46", "#dc2626", "#16a34a", "#a16207", "#2563eb", "#9333ea", "#0891b2", "#71717a", "#52525b", "#ef4444", "#22c55e", "#ca8a04", "#3b82f6", "#a855f7", "#06b6d4", "#a1a1aa"];
const ANSI_DARK = ["#a1a1aa", "#f87171", "#4ade80", "#facc15", "#60a5fa", "#c084fc", "#22d3ee", "#e4e4e7", "#71717a", "#fca5a5", "#86efac", "#fde047", "#93c5fd", "#d8b4fe", "#67e8f9", "#fafafa"];

const ansiVar = (slot, fallback) => `var(--code-ansi-${ANSI_SLOTS[slot]}, ${fallback})`;
const hex2 = (value) => value.toString(16).padStart(2, "0");

/** xterm 256-colour index to hex. */
const ansi256 = (index) => {
	if(index < 16) {
		return ANSI_DARK[index];
	}

	if(index >= 232) {
		const v = hex2(8 + (index - 232) * 10);

		return `#${v}${v}${v}`;
	}

	const cube = [0, 95, 135, 175, 215, 255];
	const n = index - 16;

	return `#${hex2(cube[Math.floor(n / 36)])}${hex2(cube[Math.floor(n / 6) % 6])}${hex2(cube[n % 6])}`;
};

// eslint-disable-next-line no-control-regex
const SGR_RE = /\x1b\[([0-9;]*)m/g;
// eslint-disable-next-line no-control-regex
const OTHER_ESCAPES_RE = /\x1b(?:\[(?![0-9;]*m)[0-9;?]*[A-Za-z]|\][^\x07]*(?:\x07|\x1b\\)|[()][0-9A-B])/g;

/** Applies one SGR parameter list to a style, returning the next style. */
const applySgr = (style, params) => {
	const step = (current, i) => {
		if(i >= params.length) {
			return current;
		}

		const code = params[i];

		if(code === 0) {
			return step({}, i + 1);
		}

		const simple = { 1: { bold: true }, 3: { italic: true }, 4: { underline: true }, 22: { bold: false }, 23: { italic: false }, 24: { underline: false }, 39: { color: undefined, colorDark: undefined } };

		if(simple[code]) {
			return step(Object.assign({}, current, simple[code]), i + 1);
		}

		if(code >= 30 && code <= 37) {
			return step(Object.assign({}, current, { color: ansiVar(code - 30, ANSI_LIGHT[code - 30]), colorDark: ansiVar(code - 30, ANSI_DARK[code - 30]) }), i + 1);
		}

		if(code >= 90 && code <= 97) {
			return step(Object.assign({}, current, { color: ansiVar(code - 82, ANSI_LIGHT[code - 82]), colorDark: ansiVar(code - 82, ANSI_DARK[code - 82]) }), i + 1);
		}

		if(code === 38 && params[i + 1] === 5) {
			const color = ansi256(params[i + 2] || 0);

			return step(Object.assign({}, current, { color, colorDark: color }), i + 3);
		}

		if(code === 38 && params[i + 1] === 2) {
			const color = `#${[params[i + 2] || 0, params[i + 3] || 0, params[i + 4] || 0].map(hex2).join("")}`;

			return step(Object.assign({}, current, { color, colorDark: color }), i + 5);
		}

		if(code === 48 && (params[i + 1] === 5 || params[i + 1] === 2)) {
			return step(current, i + (params[i + 1] === 5 ? 3 : 5));
		}

		// Backgrounds (40-47 / 100-107) and anything unknown: consumed.
		return step(current, i + 1);
	};

	return step(style, 0);
};

const ansiToken = (content, style) => {
	const fontStyle = (style.bold && "bold") || (style.italic && "italic") || (style.underline && "underline") || undefined;

	return { content, color: style.color, colorDark: style.colorDark, fontStyle };
};

/**
 * Terminal output with SGR colour codes, as renderable lines for the `lines`
 * prop. Backgrounds and cursor movements are stripped.
 *
 * @param {string} text
 * @param {number} [startLine]
 */
export const ansiToLines = (text, startLine = 1) => normalizeCode(text).replace(OTHER_ESCAPES_RE, "").split("\n").map((raw, index) => {
	const matches = Array.from(raw.matchAll(SGR_RE));
	const walked = matches.reduce((acc, match) => {
		const content = raw.slice(acc.last, match.index);
		const params = (match[1] || "0").split(";").map(Number);

		return {
			tokens: content ? acc.tokens.concat([ansiToken(content, acc.style)]) : acc.tokens,
			plain: acc.plain + content,
			last: match.index + match[0].length,
			style: applySgr(acc.style, params)
		};
	}, { tokens: [], plain: "", last: 0, style: {} });
	const tail = raw.slice(walked.last);

	return {
		number: startLine + index,
		text: walked.plain + tail,
		tokens: tail ? walked.tokens.concat([ansiToken(tail, walked.style)]) : walked.tokens
	};
});

/* ------------------------------------------------------------ unified diff */

/**
 * A `git diff` / unified patch, as renderable per-file line sets with diff
 * tints and dual old/new gutter labels.
 *
 * @param {string} patch
 * @returns {Array<{file: string, lines: object[], added: number, removed: number, hunks: Array<{header: string, at: number}>}>}
 */
export const parseUnifiedDiff = (patch) => {
	const files = [];
	const cursor = { current: null, oldNumber: 0, newNumber: 0, width: 4 };
	const pad = (value) => (value === null ? "" : String(value)).padStart(cursor.width);
	const push = (text, state, gutter) => {
		if(cursor.current) {
			cursor.current.lines.push({ number: cursor.current.lines.length + 1, text, tokens: [{ content: text }], state, gutter });
		}
	};

	normalizeCode(patch).split("\n").forEach((raw) => {
		const fileHeader = raw.match(/^diff --git a\/(.+) b\/(.+)$/);
		const plusHeader = raw.match(/^\+\+\+ (?:b\/)?(.+)$/);

		if(fileHeader || plusHeader) {
			const name = fileHeader ? fileHeader[2] : plusHeader[1];

			if(name !== "/dev/null" && (!cursor.current || cursor.current.file !== name)) {
				cursor.current = { file: name, lines: [], added: 0, removed: 0, hunks: [] };
				files.push(cursor.current);
			}
			return;
		}

		if(/^(---|index |old mode|new mode|new file|deleted file|similarity|rename |Binary )/.test(raw)) {
			return;
		}

		const hunk = raw.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/);
		const current = cursor.current;

		if(hunk && current) {
			cursor.oldNumber = Number(hunk[1]);
			cursor.newNumber = Number(hunk[3]);
			cursor.width = Math.max(String(cursor.oldNumber + Number(hunk[2] || 0)).length, String(cursor.newNumber + Number(hunk[4] || 0)).length, 2);
			current.hunks.push({ header: raw, at: current.lines.length + 1 });
			push(hunk[5].trim() || raw, { level: "info" }, `${"·".padStart(cursor.width)} ${"·".padStart(cursor.width)}`);
			return;
		}

		if(!current || (!raw && files.length === 0)) {
			return;
		}

		if(raw.startsWith("+")) {
			push(raw.slice(1), { diff: "add" }, `${pad(null)} ${pad(cursor.newNumber)}`);
			cursor.newNumber += 1;
			current.added += 1;
		} else if(raw.startsWith("-")) {
			push(raw.slice(1), { diff: "remove" }, `${pad(cursor.oldNumber)} ${pad(null)}`);
			cursor.oldNumber += 1;
			current.removed += 1;
		} else if(raw.startsWith(" ") || raw === "") {
			if(current.lines.length === 0 && raw === "") {
				return;
			}
			push(raw.slice(1), undefined, `${pad(cursor.oldNumber)} ${pad(cursor.newNumber)}`);
			cursor.oldNumber += 1;
			cursor.newNumber += 1;
		}
	});

	return files;
};
