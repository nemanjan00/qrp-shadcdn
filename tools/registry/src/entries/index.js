// The package's ReUI entries: the aggregate `@nemanjan00/qrp-shadcdn/reui` and
// one per primitive (`@nemanjan00/qrp-shadcdn/reui/rating`), read from
// package.json's `exports`. Code that imports from the aggregate entry is
// rewritten to the per-primitive ones, so an app importing Rating does not put
// date-fns, @tanstack/*, shiki or libphonenumber-js into its module graph.
//
// Synchronous (cached reads): the converter's Babel plugin asks for the map
// while it transforms.
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import source from "../source/index.js";

const PACKAGE = "@nemanjan00/qrp-shadcdn";
const REUI = `${PACKAGE}/reui`;
const REUI_EXPORT = /^\.\/reui\/([a-z0-9-]+)$/;
const DIRECT = /^export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([A-Za-z_$][\w$]*)/gm;
const NAMED = /^export\s*\{([^}]*)\}(?:\s*from\s*"([^"]+)")?/gm;
const STAR = /^export\s*\*\s*from\s*"([^"]+)"/gm;
// `import { A, B as C } from "@nemanjan00/qrp-shadcdn/reui";`, one statement.
const AGGREGATE_IMPORT = /^import\s*\{([^}]*)\}\s*from\s*"@nemanjan00\/qrp-shadcdn\/reui";?[ \t]*$/gm;

const cache = new Map();
const cached = (key, fn) => {
	if(!cache.has(key)) {
		cache.set(key, fn());
	}
	return cache.get(key);
};

const read = (root, path) => readFileSync(join(root, path), "utf8");

/** "A as B" → { imported: "A", local: "B" }. */
const specifierOf = (text) => {
	const parts = text.trim().split(/\s+as\s+/);
	return { imported: parts[0], local: parts[parts.length - 1] };
};

const listOf = (text) => text.split(",").map((one) => one.trim()).filter(Boolean);

/**
 * Names a module exports, read statically (following `export * from` and
 * `export { … } from` into sibling files).
 * @returns {string[]}
 */
const exportsOf = (root, path) => cached(`exports:${root}:${path}`, () => {
	const code = read(root, path);
	const direct = Array.from(code.matchAll(DIRECT), (match) => match[1]);
	const named = Array.from(code.matchAll(NAMED)).flatMap((match) => listOf(match[1]).map((one) => specifierOf(one).local));
	const starred = Array.from(code.matchAll(STAR), (match) => posix.normalize(posix.join(posix.dirname(path), match[1])))
		.flatMap((file) => exportsOf(root, file).filter((name) => name !== "default"));
	return Array.from(new Set(direct.concat(named, starred)));
});

/**
 * The per-primitive entries package.json declares.
 * @returns {{ name: string, specifier: string, file: string, types: string }[]}
 */
const primitives = (root) => cached(`primitives:${root}`, () => {
	const pkg = JSON.parse(read(root, "package.json"));
	return Object.entries(pkg.exports || {})
		.filter(([key]) => REUI_EXPORT.test(key))
		.map(([key, target]) => ({
			name: key.match(REUI_EXPORT)[1],
			specifier: `${PACKAGE}${key.slice(1)}`,
			file: target.default.replace(/^\.\//, ""),
			types: target.types.replace(/^\.\//, "")
		}));
});

/**
 * Export name → the per-primitive specifier that exports it. A name two
 * primitives export goes to the first, in package.json order.
 * @returns {Map<string, string>}
 */
const exportMap = (root) => cached(`map:${root}`, () => primitives(root).reduce((map, entry) => {
	exportsOf(root, entry.file).filter((name) => !map.has(name)).forEach((name) => map.set(name, entry.specifier));
	return map;
}, new Map()));

/**
 * Groups imported names by the per-primitive entry that exports them.
 * @param {string} root the repository
 * @param {string[]} names import specifiers' text ("Rating", "Badge as ReuiBadge")
 * @returns {[string, string[]][]} [specifier, names] pairs, sorted by specifier
 */
const split = (root, names) => {
	const map = exportMap(root);
	const groups = names.reduce((all, text) => {
		const imported = specifierOf(text).imported;
		const specifier = map.get(imported);
		if(!specifier) {
			throw new Error(`${imported} is not exported by any ${REUI}/<name> entry`);
		}
		return Object.assign({}, all, { [specifier]: (all[specifier] || []).concat(text.trim()) });
	}, {});
	return Object.keys(groups).sort().map((specifier) => [specifier, groups[specifier]]);
};

/** npm package name of a bare specifier ("date-fns/locale" → "date-fns"). */
const packageOf = (specifier) => specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");

/**
 * The optional peer dependencies a module reaches through its relative
 * imports, dynamic ones included (Code Block loads shiki on demand).
 * test/treeshake.test.js checks the same against esbuild's graph.
 * @returns {string[]} sorted
 */
const peersOf = (root, path) => cached(`peers:${root}:${path}`, () => {
	const pkg = JSON.parse(read(root, "package.json"));
	const optional = Object.keys(pkg.peerDependenciesMeta || {}).filter((name) => pkg.peerDependenciesMeta[name].optional);
	const walk = (pending, seen) => {
		const next = pending.filter((one) => !seen.has(one));
		if(!next.length) {
			return seen;
		}
		const imports = next.map((one) => [one, source.importsOf(read(root, one))]);
		const local = imports.flatMap(([from, list]) => list.filter((one) => one.startsWith(".")).map((one) => posix.normalize(posix.join(posix.dirname(from), one))));
		const bare = imports.flatMap(([, list]) => list.filter((one) => !one.startsWith(".")).map(packageOf));
		return walk(local, new Set(Array.from(seen).concat(next, bare.map((name) => `npm:${name}`))));
	};
	return Array.from(walk([path], new Set()))
		.filter((one) => one.startsWith("npm:")).map((one) => one.slice(4))
		.filter((name) => optional.includes(name)).sort();
});

/**
 * Rewrites every `import { … } from "@nemanjan00/qrp-shadcdn/reui"` in `code`
 * into one import per primitive entry.
 * @returns {string}
 */
const rewrite = (root, code) => code.replace(AGGREGATE_IMPORT, (_, list) => split(root, listOf(list))
	.map(([specifier, names]) => `import { ${names.join(", ")} } from "${specifier}";`)
	.join("\n"));

const entries = {
	PACKAGE,
	REUI,
	primitives,
	exportsOf,
	exportMap,
	split,
	peersOf,
	rewrite
};

export default entries;
