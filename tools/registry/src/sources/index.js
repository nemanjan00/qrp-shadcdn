// The package files Tailwind must scan for an installed file that imports
// the npm package instead of ejected sources (examples, blocks, templates):
// the module of each imported name and every module it reaches through
// relative imports, a per-primitive ReUI entry's modules, and a look's class
// data (`styles/<look>.js` restyles at runtime with `styles/data/<look>.js`).
// The registry adds one `@source` line per file to the app's stylesheet, so
// Tailwind generates the classes of the components an app imports, not of
// the whole package (about 6 KB of CSS for a Button, not 63 KB).
//
// The lines start with `@source not "<package>"`: with automatic source
// detection on (the default), Tailwind 4 scans the whole folder of a file an
// `@source` names inside node_modules (components/button.js brings every
// component: 26 KB instead of 7 KB). A later `@source` wins over an earlier
// `not`, so the files listed after it are still scanned. The shadcn CLI
// appends new lines at the end of the stylesheet, after the `not`.
//
// Synchronous (cached reads), like src/entries.
import { readFileSync } from "node:fs";
import { join, posix } from "node:path";
import source from "../source/index.js";
import entries from "../entries/index.js";

const PACKAGE = "@nemanjan00/qrp-shadcdn";
// The installed package, relative to the app's stylesheet (components.json
// "tailwind.css"): right for the usual src/style.css of Vite. docs/registry.md
// says when to change it.
const BASE = "../node_modules/@nemanjan00/qrp-shadcdn";
const MAIN = "index.js";
// `export * from "./components/button.js"` in the main entry.
const STAR = /^export\s*\*\s*from\s*"(\.[^"]+)"/gm;
// `@nemanjan00/qrp-shadcdn/styles/<look>.js`: the look's runtime module.
const LOOK_MODULE = /^\/styles\/([a-z]+)\.js$/;
const REUI_PRIMITIVE = /^\/reui\/[a-z0-9-]+$/;

const cache = new Map();
const cached = (key, fn) => {
	if(!cache.has(key)) {
		cache.set(key, fn());
	}
	return cache.get(key);
};

const read = (root, path) => readFileSync(join(root, path), "utf8");

const isRelative = (specifier) => specifier.startsWith("./") || specifier.startsWith("../");

/**
 * Export name → the module of the main entry that exports it (first wins,
 * in index.js order). qrp's re-exported names are not in it: qrp renders no
 * classes.
 * @returns {Map<string, string>}
 */
const mainExports = (root) => cached(`main:${root}`, () => Array.from(read(root, MAIN).matchAll(STAR), (match) => posix.normalize(match[1]))
	.reduce((map, file) => {
		entries.exportsOf(root, file).filter((name) => !map.has(name)).forEach((name) => map.set(name, file));
		return map;
	}, new Map()));

/**
 * A module and every module it reaches through relative imports (static,
 * re-exports and `import("…")`).
 * @returns {string[]} repository paths
 */
const closureOf = (root, path) => cached(`closure:${root}:${path}`, () => {
	const walk = (pending, seen) => {
		const next = pending.filter((one) => !seen.has(one));
		if(!next.length) {
			return seen;
		}
		const local = next.flatMap((from) => source.importsOf(read(root, from))
			.filter(isRelative)
			.map((one) => posix.normalize(posix.join(posix.dirname(from), one))));
		return walk(local, new Set(Array.from(seen).concat(next)));
	};
	return Array.from(walk([path], new Set()));
});

/**
 * The modules one import of the package starts from.
 * @param {string} root
 * @param {string} specifier "@nemanjan00/qrp-shadcdn", ".../reui/rating", ".../styles/vega.js"…
 * @param {string[]} names the imported names (none for a side-effect import)
 * @returns {string[]}
 */
const rootsOf = (root, specifier, names) => {
	const subpath = specifier.slice(PACKAGE.length);
	if(!subpath) {
		const map = mainExports(root);
		return names.map((name) => map.get(name)).filter(Boolean);
	}
	if(subpath === "/reui") {
		const map = entries.exportMap(root);
		return names.map((name) => map.get(name)).filter(Boolean)
			.map((one) => entries.primitives(root).find((entry) => entry.specifier === one).file);
	}
	if(REUI_PRIMITIVE.test(subpath)) {
		const entry = entries.primitives(root).find((one) => one.specifier === specifier);
		return entry ? [entry.file] : [];
	}
	const look = subpath.match(LOOK_MODULE);
	if(look) {
		return [`styles/data/${look[1]}.js`];
	}
	return [];
};

/**
 * Package files a source's imports of the package reach, sorted.
 * @param {string} root the repository
 * @param {string} code an installed file's content
 * @returns {string[]} repository paths ("components/button.js", "utils/index.js")
 */
const filesOf = (root, code) => {
	if(!code.includes(PACKAGE)) {
		return [];
	}
	const ofPackage = (specifier) => specifier === PACKAGE || specifier.startsWith(`${PACKAGE}/`);
	const named = source.namedImportsOf(code).filter((entry) => ofPackage(entry.source));
	const bare = source.importsOf(code).filter(ofPackage).filter((specifier) => !named.some((entry) => entry.source === specifier));
	const starts = named.flatMap((entry) => rootsOf(root, entry.source, entry.names))
		.concat(bare.flatMap((specifier) => rootsOf(root, specifier, [])));
	// A look's data is plain class strings: scanned as is, not walked.
	const files = starts.flatMap((one) => (one.startsWith("styles/data/") ? [one] : closureOf(root, one)));
	return Array.from(new Set(files)).filter((one) => one.endsWith(".js")).sort();
};

/** The stylesheet line that scans one package file. */
const lineOf = (file) => `@source "${BASE}/${file}"`;

/** The line before them: no other file of the package (see the top of this file). */
const NOT_PACKAGE = `@source not "${BASE}"`;

/** The look data a source's look import (`styles/<look>.js`, added by src/looks) needs scanned. */
const lookFilesOf = (code, look) => (code.includes(`"${PACKAGE}/styles/${look}.js"`) ? [`styles/data/${look}.js`] : []);

/**
 * An item's `css`: `@source not "<package>"`, then one `@source` line per
 * package file, sorted; undefined when it imports none.
 * @param {string[]} files
 * @returns {Object<string, object>|undefined}
 */
const cssOf = (files) => {
	const list = Array.from(new Set(files)).sort();
	if(!list.length) {
		return undefined;
	}
	return list.reduce((css, file) => Object.assign(css, { [lineOf(file)]: {} }), { [NOT_PACKAGE]: {} });
};

const sources = {
	PACKAGE,
	BASE,
	NOT_PACKAGE,
	filesOf,
	lookFilesOf,
	closureOf,
	lineOf,
	cssOf
};

export default sources;
