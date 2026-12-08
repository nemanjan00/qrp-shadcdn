// Reading and rewriting a JavaScript source without reformatting it: Babel
// parses it, and every change is an exact text edit on the original string,
// so an installed file reads like the file in this repository.
import babel from "@babel/core";

const PARSE_OPTIONS = {
	sourceType: "module",
	configFile: false,
	babelrc: false,
	parserOpts: { plugins: ["importAttributes"] }
};
// The converter's marker line in tools/reui-port's ported examples.
const GENERATED = /^\/\/ @generated .*\n/gm;

/**
 * @param {string} code
 * @returns {object} a Babel File node
 */
const parse = (code) => babel.parseSync(code, PARSE_OPTIONS);

/**
 * Every module specifier a source names: static imports, re-exports and
 * `import("…")` with a literal.
 * @param {object} ast
 * @returns {Array<{value: string, start: number, end: number}>} the string
 *   literal's value and its position (quotes included)
 */
const specifiersOf = (ast) => {
	const found = [];
	babel.traverse(ast, {
		"ImportDeclaration|ExportNamedDeclaration|ExportAllDeclaration": (path) => {
			const source = path.node.source;
			if(source) {
				found.push({ value: source.value, start: source.start, end: source.end });
			}
		},
		CallExpression: (path) => {
			const [first] = path.node.arguments;
			if(path.node.callee.type === "Import" && first && first.type === "StringLiteral") {
				found.push({ value: first.value, start: first.start, end: first.end });
			}
		}
	});
	return found;
};

/**
 * Applies text edits (non-overlapping) to a source.
 * @param {string} code
 * @param {Array<{start: number, end: number, text: string}>} edits
 * @returns {string}
 */
const applyEdits = (code, edits) => edits.slice()
	.sort((a, b) => b.start - a.start)
	.reduce((text, edit) => text.slice(0, edit.start) + edit.text + text.slice(edit.end), code);

const source = {
	parse,

	/**
	 * Specifiers a bundler must resolve while linking: static imports and
	 * re-exports, not `import("…")`.
	 */
	staticImportsOf: (code) => Array.from(new Set(parse(code).program.body
		.filter((node) => ["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration"].includes(node.type) && node.source)
		.map((node) => node.source.value))),

	/** Module specifiers a source imports, in order, without duplicates. */
	importsOf: (code) => Array.from(new Set(specifiersOf(parse(code)).map((entry) => entry.value))),

	/**
	 * Rewrites module specifiers: `map(specifier)` returns the new one, or
	 * null to keep it.
	 * @param {string} code
	 * @param {(specifier: string) => (string|null)} map
	 * @returns {string}
	 */
	rewriteImports: (code, map) => {
		const edits = specifiersOf(parse(code))
			.map((entry) => ({ entry, next: map(entry.value) }))
			.filter((change) => change.next !== null && change.next !== undefined && change.next !== change.entry.value)
			.map((change) => ({ start: change.entry.start, end: change.entry.end, text: JSON.stringify(change.next) }));
		return applyEdits(code, edits);
	},

	/**
	 * Static imports with the names they bind: `import { A, B as C } from "x"`
	 * gives `{ source: "x", names: ["A", "B"] }` (the exported names).
	 * @param {string} code
	 * @returns {Array<{source: string, names: string[]}>}
	 */
	namedImportsOf: (code) => parse(code).program.body
		.filter((node) => node.type === "ImportDeclaration")
		.map((node) => ({
			source: node.source.value,
			names: node.specifiers
				.filter((specifier) => specifier.type === "ImportSpecifier")
				.map((specifier) => (specifier.imported.type === "Identifier" ? specifier.imported.name : specifier.imported.value))
		})),

	/** Drops the converter's `// @generated …` line. */
	stripGenerated: (code) => code.replace(GENERATED, ""),

	applyEdits
};

export default source;
