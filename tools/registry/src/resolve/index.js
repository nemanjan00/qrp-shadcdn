// Turns item specs (src/catalog) into registry items: each file's content
// with its imports pointing where the installed files land, the files an
// item pulls in through relative imports (a block's components, its data),
// and its dependencies, npm and registry.
import { readFile, readdir, access } from "node:fs/promises";
import { join, posix } from "node:path";
import source from "../source/index.js";
import entriesOf from "../entries/index.js";
import sources from "../sources/index.js";

const PACKAGE = "@nemanjan00/qrp-shadcdn";
// The package's JavaScript entries and the files they are; each ReUI
// primitive's own entry (`/reui/rating`) is added from package.json.
const ENTRY_FILES = { [PACKAGE]: "index.js", [`${PACKAGE}/reui`]: "reui/index.js" };
const QRP = "@nemanjan00/qrp";
// Templates import their blocks through a Vite alias.
const BLOCKS_ALIAS = /^@blocks\//;
// A template's own stylesheet is its whole app's Tailwind entry: the app's
// own CSS (docs/registry.md) takes its place.
const TEMPLATE_STYLESHEET = /^import "\.\/style\.css";\n/m;
const EXPORT = /^export (?:const|function|let) (\w+)/gm;
// Items resolved at a time (each reads its files at once).
const BATCH = 64;

/** Runs `fn` over `list`, `size` at a time, keeping order. */
const inBatches = (list, size, fn) => Array.from({ length: Math.ceil(list.length / size) }, (_, index) => list.slice(index * size, (index + 1) * size))
	.reduce((previous, batch) => previous.then((done) => Promise.all(batch.map(fn)).then((results) => done.concat(results))), Promise.resolve([]));

const isRelative = (specifier) => specifier.startsWith("./") || specifier.startsWith("../");

/** npm package name of a bare specifier ("date-fns/locale" → "date-fns"). */
const packageOf = (specifier) => specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");

/** Import specifier from one installed file to another. */
const relativeTarget = (from, to) => {
	const path = posix.relative(posix.dirname(from), to);
	return path.startsWith(".") ? path : `./${path}`;
};

const exists = (root, path) => access(join(root, path)).then(() => true, () => false);

/**
 * Optional peer dependencies of the package, and which of them each export
 * of the package entry reaches through its imports.
 */
const peerIndex = (root) => readFile(join(root, "package.json"), "utf8").then((body) => {
	const pkg = JSON.parse(body);
	const optional = Object.keys(pkg.peerDependenciesMeta || {}).filter((name) => pkg.peerDependenciesMeta[name].optional);
	const cache = new Map();
	const peersOf = (path, seen, linkOnly) => {
		if(seen.has(path)) {
			return Promise.resolve([]);
		}
		seen.add(path);
		return readFile(join(root, path), "utf8").then((code) => {
			const imports = linkOnly ? source.staticImportsOf(code) : source.importsOf(code);
			const direct = imports.filter((one) => !isRelative(one)).map(packageOf).filter((name) => optional.includes(name));
			const local = imports.filter(isRelative).map((one) => posix.normalize(posix.join(posix.dirname(path), one)));
			return Promise.all(local.map((one) => peersOf(one, seen, linkOnly))).then((nested) => Array.from(new Set(direct.concat(nested.flat()))));
		}, () => []);
	};
	const cachedPeersOf = (path, linkOnly = false) => {
		const key = `${linkOnly}:${path}`;
		if(!cache.has(key)) {
			cache.set(key, peersOf(path, new Set(), linkOnly));
		}
		return cache.get(key);
	};
	const exportsOf = (folder) => readdir(join(root, folder))
		.then((files) => Promise.all(files.filter((one) => one.endsWith(".js") && one !== "index.js")
			.map((one) => readFile(join(root, folder, one), "utf8").then((code) => Array.from(code.matchAll(EXPORT), (match) => [match[1], `${folder}/${one}`])))))
		.then((lists) => lists.flat());
	// A bundler links every module an entry re-exports before it tree-shakes,
	// so an app importing anything from an entry needs the optional peers the
	// entry reaches statically (Vite fails the build on a missing one): all of
	// them for the aggregate `/reui`, only its own for `/reui/<name>`.
	const entryFiles = entriesOf.primitives(root).reduce((all, entry) => Object.assign({}, all, { [entry.specifier]: entry.file }), ENTRY_FILES);
	const entries = Object.keys(entryFiles);
	return Promise.all([exportsOf("components"), exportsOf("reui"), exportsOf("utils")].concat(entries.map((entry) => cachedPeersOf(entryFiles[entry], true))))
		.then((lists) => ({
			optional,
			exportFile: new Map(lists.slice(0, 3).flat()),
			peersOf: cachedPeersOf,
			entryPeers: new Map(entries.map((entry, index) => [entry, lists[3 + index]]))
		}));
});

/**
 * npm dependencies of a file's bare imports.
 * @returns {Promise<string[]>}
 */
const npmDependencies = (code, peers) => {
	const imports = source.namedImportsOf(code).filter((entry) => !isRelative(entry.source) && !BLOCKS_ALIAS.test(entry.source));
	const dynamic = source.importsOf(code).filter((one) => !isRelative(one) && !BLOCKS_ALIAS.test(one));
	const packages = dynamic.map(packageOf);
	const fromPackage = imports.filter((entry) => packageOf(entry.source) === PACKAGE).flatMap((entry) => entry.names);
	const files = Array.from(new Set(fromPackage.map((name) => peers.exportFile.get(name)).filter(Boolean)));
	const linked = Array.from(new Set(dynamic.filter((one) => peers.entryPeers.has(one)))).flatMap((one) => peers.entryPeers.get(one));
	return Promise.all(files.map((file) => peers.peersOf(file))).then((reached) => {
		const all = packages.concat(reached.flat(), linked, packages.includes(PACKAGE) ? [QRP] : []);
		return Array.from(new Set(all));
	});
};

/** source path → { item, file } for every file an item names (and icon helper copies). */
const ownership = (items) => items.reduce((owners, item) => {
	item.files.forEach((one) => owners.set(one.source, { item: item.name, file: one }));
	(item.aliases || []).forEach((alias) => owners.set(alias, { item: item.name, file: item.files[0] }));
	return owners;
}, new Map());

const typeForPulled = (path) => (path.endsWith(".js") ? "registry:component" : "registry:file");

/**
 * Resolves one item: reads and rewrites its files, follows relative imports.
 * @returns {Promise<object>} the item with `files[].content`, `dependencies`,
 *   `registryDependencies` and `packageFiles`
 */
const resolveItem = (root, item, owners, peers) => {
	const files = item.files.map((one) => Object.assign({}, one));
	const local = new Map(files.map((one) => [one.source, one]));
	const registryDependencies = new Set(item.registryDependencies || []);
	const dependencies = new Set();

	const targetOf = (from, specifier) => {
		const path = BLOCKS_ALIAS.test(specifier)
			? specifier.replace(BLOCKS_ALIAS, "blocks/")
			: posix.normalize(posix.join(posix.dirname(from.source), specifier));
		const owner = owners.get(path);
		if(owner && owner.item !== item.name) {
			registryDependencies.add(owner.item);
			return Promise.resolve(relativeTarget(from.target, owner.file.target));
		}
		if(local.has(path)) {
			return Promise.resolve(relativeTarget(from.target, local.get(path).target));
		}
		return exists(root, path).then((found) => {
			if(!found) {
				throw new Error(`${from.source}: cannot resolve "${specifier}"`);
			}
			const pulled = { source: path, target: posix.normalize(posix.join(posix.dirname(from.target), specifier)), type: typeForPulled(path), kind: from.kind };
			files.push(pulled);
			local.set(path, pulled);
			return relativeTarget(from.target, pulled.target);
		});
	};

	const resolveFile = (one) => readFile(join(root, one.source), "utf8").then((raw) => {
		if(!one.source.endsWith(".js")) {
			one.content = raw;
			return null;
		}
		const code = one.template ? source.stripGenerated(raw).replace(TEMPLATE_STYLESHEET, "") : source.stripGenerated(raw);
		const specifiers = source.importsOf(code).filter((specifier) => isRelative(specifier) || BLOCKS_ALIAS.test(specifier));
		return Promise.all(specifiers.map((specifier) => targetOf(one, specifier).then((next) => [specifier, next])))
			.then((pairs) => {
				const map = new Map(pairs);
				one.content = source.rewriteImports(code, (specifier) => (map.has(specifier) ? map.get(specifier) : null));
				return npmDependencies(one.content, peers);
			})
			.then((names) => names.forEach((name) => dependencies.add(name)));
	});

	// Files pulled in while resolving are resolved too, until none are left.
	const drain = (done) => {
		const pending = files.filter((one) => !done.has(one));
		if(!pending.length) {
			return Promise.resolve();
		}
		pending.forEach((one) => done.add(one));
		return Promise.all(pending.map(resolveFile)).then(() => drain(done));
	};

	return drain(new Set()).then(() => {
		registryDependencies.delete(item.name);
		const packageFiles = files.filter((one) => one.source.endsWith(".js")).flatMap((one) => sources.filesOf(root, one.content));
		return Object.assign({}, item, {
			files,
			// Package files its imports reach: the stylesheet scans these (src/emit).
			packageFiles: Array.from(new Set(packageFiles)).sort(),
			dependencies: Array.from(dependencies).sort(),
			registryDependencies: Array.from(registryDependencies).sort()
		});
	});
};

const resolve = {
	/**
	 * @param {string} root the repository
	 * @param {object[]} items from catalog.load
	 * @returns {Promise<object[]>}
	 */
	items: (root, items) => {
		const owners = ownership(items);
		return peerIndex(root).then((peers) => inBatches(items, BATCH, (item) => resolveItem(root, item, owners, peers)));
	},

	relativeTarget,
	packageOf,
	inBatches
};

export default resolve;
