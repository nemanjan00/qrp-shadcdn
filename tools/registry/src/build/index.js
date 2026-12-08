// The whole registry build, for bin/build-registry.js and bin/build-site.js:
// item specs (src/catalog) → resolved items (src/resolve) → one folder of
// registry JSON per style (src/emit) → the template downloads (src/templates).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import catalog from "../catalog/index.js";
import resolve from "../resolve/index.js";
import emit from "../emit/index.js";
import looks from "../looks/index.js";
import templates from "../templates/index.js";
import pins from "../pins/index.js";

const percent = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : "-");

/** One line per look: how much of what it changes the ejected sources picked up. */
const reportLine = (result) => {
	const changes = looks.changesOf(result.look);
	const hit = changes.filter((entry) => result.swapped.has(entry)).length;
	const coverage = changes.length ? `, ${hit}/${changes.length} changed slots/cvas rewritten in ejected sources (${percent(hit, changes.length)})` : "";
	return `  ${emit.stylesOf(result.look).join(" + ").padEnd(26)} ${result.items} items${coverage}`;
};

/**
 * The look list a --looks value names ("new-york,base-nova,radix-lyra").
 * @param {string|null} value
 * @returns {string[]}
 */
const looksOf = (value) => {
	if(!value) {
		return looks.LOOKS;
	}
	return Array.from(new Set(value.split(",").map((style) => {
		const look = looks.lookOf(style.trim());
		if(!look) {
			throw new Error(`unknown style "${style}" (new-york, or <radix|base>-<look> with a look of ${looks.LOOKS.slice(1).join(", ")})`);
		}
		return look;
	})));
};

const build = {
	looksOf,

	/**
	 * Builds the registry into `out`: r/<style>/<name>.json,
	 * r/<style>/registry.json, registry.json and templates/<name>.zip.
	 * @param {object} options
	 * @param {string} options.root the repository
	 * @param {string} options.out the site folder
	 * @param {string[]} [options.looks] default: every look
	 * @param {(line: string) => void} [options.log]
	 * @returns {Promise<{items: object[], results: object[], zips: object[]}>}
	 */
	run: (options) => {
		const log = options.log || (() => {});
		const started = Date.now();
		return readFile(join(options.root, "package.json"), "utf8")
			.then((body) => JSON.parse(body))
			.then((pkg) => catalog.load(options.root)
				.then((items) => resolve.items(options.root, items))
				// Installs get this release and its qrp range, not whatever npm has.
				.then((items) => items.map((item) => pins.item(item, pins.rangesOf(pkg))))
				.then((items) => emit.write({ out: options.out, items, looks: options.looks, homepage: pkg.homepage })
					.then((results) => templates.pack({ root: options.root, out: join(options.out, "templates"), items, ranges: pins.rangesOf(pkg) })
						.then((zips) => ({ items, results, zips })))))
			.then((built) => {
				log(`registry built: ${options.out}/r/{style}/{name}.json (${built.items.length} items, ${((Date.now() - started) / 1000).toFixed(1)} s)`);
				built.results.forEach((result) => log(reportLine(result)));
				log(`  templates: ${built.zips.map((zip) => zip.name).join(", ")} → ${join(options.out, "templates")}/`);
				return built;
			});
	}
};

export default build;
