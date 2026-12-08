// Writes the registry the way the shadcn CLI reads it:
//
//   <out>/r/<style>/<name>.json      one registry-item.json per item, contents inlined
//   <out>/r/<style>/registry.json    that style's index (registry.json schema, no contents)
//   <out>/registry.json              the default style's index, at the registry root
//
// Styles: "new-york" (qrp-shadcdn's default) and each look under both names
// shadcn and ReUI use, radix-<look> and base-<look> (same output: the
// React primitive library is what differs upstream, and qrp-shadcdn replaces
// it). base-<look> files are hard links to radix-<look>'s where the disk allows.
import { mkdir, rm, writeFile, link, copyFile } from "node:fs/promises";
import { join } from "node:path";
import looks from "../looks/index.js";
import sources from "../sources/index.js";

const ITEM_SCHEMA = "https://ui.shadcn.com/schema/registry-item.json";
const REGISTRY_SCHEMA = "https://ui.shadcn.com/schema/registry.json";
// The registry namespace items name each other with; an app maps it to the
// registry's URL in components.json ("registries": {"@qrp": …}).
const NAMESPACE = "@qrp";
const LOOK_PREFIXES = ["radix", "base"];
// The shadcn CLI asks a Tailwind v4 project's "new-york" registry for
// "new-york-v4": both names serve the default.
const DEFAULT_STYLES = ["new-york", "new-york-v4"];
// Items written at a time.
const BATCH = 128;

/** Style directory names for a look: new-york (+ new-york-v4), or radix-<look> and base-<look>. */
const stylesOf = (look) => (look === looks.DEFAULT_LOOK ? DEFAULT_STYLES : LOOK_PREFIXES.map((prefix) => `${prefix}-${look}`));

const inBatches = (list, size, fn) => Array.from({ length: Math.ceil(list.length / size) }, (_, index) => list.slice(index * size, (index + 1) * size))
	.reduce((previous, batch) => previous.then((done) => Promise.all(batch.map(fn)).then((results) => done.concat(results))), Promise.resolve([]));

/**
 * One item in one look: file contents with the look's classes inlined.
 * @returns {{json: object, swapped: string[]}}
 */
const itemFor = (item, look, style) => {
	const swapped = [];
	const files = item.files.map((file) => {
		const rewritable = file.target.endsWith(".js") && file.kind !== "none";
		const result = rewritable
			? looks.inline(file.content, { look, kind: file.kind, reuiItem: file.reuiItem, addImport: file.type === "registry:block" || Boolean(file.template) })
			: { code: file.content, swapped: [] };
		swapped.push(...result.swapped);
		return { path: file.target, type: file.type, target: file.target, content: result.code };
	});
	// The setup item's stylesheet lines and packages differ per look. Any other
	// item scans the package files it imports, and the look's data when its
	// files import the look's module.
	const own = item.perLook ? item.perLook[look] : null;
	const scanned = (item.packageFiles || []).concat(files.flatMap((file) => sources.lookFilesOf(file.content, look)));
	const json = {
		$schema: ITEM_SCHEMA,
		name: item.name,
		type: item.type,
		title: item.title,
		description: item.description,
		dependencies: own ? own.dependencies : item.dependencies,
		registryDependencies: item.registryDependencies.map((name) => `${NAMESPACE}/${name}`),
		files,
		css: own ? own.css : sources.cssOf(scanned),
		categories: item.categories,
		meta: Object.assign({}, item.meta, { style, look })
	};
	return { json, swapped };
};

/** An index entry: the item without file contents. */
const indexEntry = (json) => Object.assign({}, json, {
	$schema: undefined,
	files: json.files.map((file) => ({ path: file.path, type: file.type, target: file.target }))
});

const registryIndex = (entries, homepage) => ({
	$schema: REGISTRY_SCHEMA,
	name: "qrp",
	homepage,
	items: entries
});

const writeJson = (path, data) => writeFile(path, `${JSON.stringify(data, null, "\t")}\n`);

// Same bytes under another style name: a hard link, or a copy.
const mirror = (from, to) => link(from, to).catch(() => copyFile(from, to));

/**
 * Writes one look (all its style names).
 * @returns {Promise<{look: string, items: number, swapped: Set<string>}>}
 */
const writeLook = (out, items, look, homepage) => {
	const [main, ...aliases] = stylesOf(look);
	const dirs = [main].concat(aliases).map((style) => join(out, "r", style));
	const swapped = new Set();
	return Promise.all(dirs.map((dir) => mkdir(dir, { recursive: true })))
		.then(() => inBatches(items, BATCH, (item) => {
			const result = itemFor(item, look, main);
			// Coverage counts ejected sources: examples and blocks restyle at runtime.
			if(item.meta && item.meta.kind === "eject") {
				result.swapped.forEach((entry) => swapped.add(entry));
			}
			const file = `${item.name}.json`;
			return writeJson(join(dirs[0], file), result.json)
				.then(() => Promise.all(dirs.slice(1).map((dir) => mirror(join(dirs[0], file), join(dir, file)))))
				.then(() => indexEntry(result.json));
		}))
		.then((entries) => Promise.all(dirs.map((dir, index) => writeJson(join(dir, "registry.json"), registryIndex(entries.map((entry) => Object.assign({}, entry, { meta: Object.assign({}, entry.meta, { style: [main].concat(aliases)[index] }) })), homepage)))))
		.then(() => ({ look, items: items.length, swapped }));
};

const emit = {
	NAMESPACE,
	stylesOf,
	itemFor,

	/**
	 * Writes every look.
	 * @param {object} options
	 * @param {string} options.out the site folder (r/ and registry.json go in it)
	 * @param {object[]} options.items resolved items
	 * @param {string[]} [options.looks] default: all
	 * @param {string} options.homepage
	 * @returns {Promise<object[]>} per look: { look, items, swapped }
	 */
	write: (options) => {
		const list = options.looks || looks.LOOKS;
		return rm(join(options.out, "r"), { recursive: true, force: true })
			.then(() => list.reduce((previous, look) => previous.then((done) => writeLook(options.out, options.items, look, options.homepage)
				.then((result) => done.concat([result]))), Promise.resolve([])))
			.then((results) => {
				// The root index: the default style, the same entries as r/new-york/registry.json.
				const entries = options.items.map((item) => indexEntry(itemFor(Object.assign({}, item, { files: item.files.map((file) => Object.assign({}, file, { kind: "none" })) }), looks.DEFAULT_LOOK, looks.DEFAULT_LOOK).json));
				return writeJson(join(options.out, "registry.json"), registryIndex(entries, options.homepage)).then(() => results);
			});
	}
};

export default emit;
