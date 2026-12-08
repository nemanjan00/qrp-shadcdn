// Builds qrp-shadcdn's shadcn-compatible registry into the site folder:
// every ReUI example, every stock component and ReUI primitive (ejectable
// source), every block and template, in new-york and the eight looks.
// bin/build-site.js runs it; the site serves it at /r/{style}/{name}.json.
//
//   node bin/build-registry.js                  → site/r/…, site/registry.json, site/templates/*.zip
//   node bin/build-registry.js --out /tmp/reg   → elsewhere
//   node bin/build-registry.js --looks new-york,nova
//
// How it works and how to install from it: docs/registry.md and
// tools/registry/README.md.
import { readFile } from "node:fs/promises";
import { dirname, join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import catalog from "../tools/registry/src/catalog/index.js";
import resolve from "../tools/registry/src/resolve/index.js";
import emit from "../tools/registry/src/emit/index.js";
import looks from "../tools/registry/src/looks/index.js";
import templates from "../tools/registry/src/templates/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_OUT = join(ROOT, "site");

const args = process.argv.slice(2);
const option = (name) => {
	const index = args.indexOf(`--${name}`);
	return index === -1 ? null : args[index + 1];
};

const out = option("out") ? resolvePath(option("out")) : DEFAULT_OUT;
const lookList = option("looks") ? option("looks").split(",").map((style) => {
	const look = looks.lookOf(style.trim());
	if(!look) {
		throw new Error(`unknown style "${style}" (new-york, or <radix|base>-<look> with a look of ${looks.LOOKS.slice(1).join(", ")})`);
	}
	return look;
}) : looks.LOOKS;

const percent = (part, whole) => (whole ? `${Math.round((part / whole) * 100)}%` : "-");

/** How much of what a look changes the ejected sources picked up. */
const report = (result) => {
	const changes = looks.changesOf(result.look);
	const hit = changes.filter((entry) => result.swapped.has(entry)).length;
	const coverage = changes.length ? `, ${hit}/${changes.length} changed slots/cvas rewritten in ejected sources (${percent(hit, changes.length)})` : "";
	console.log(`  ${emit.stylesOf(result.look).join(" + ").padEnd(26)} ${result.items} items${coverage}`);
};

const started = Date.now();

readFile(join(ROOT, "package.json"), "utf8")
	.then((body) => JSON.parse(body))
	.then((pkg) => catalog.load(ROOT)
		.then((items) => resolve.items(ROOT, items))
		.then((items) => emit.write({ out, items, looks: lookList, homepage: pkg.homepage })
			.then((results) => templates.pack({ root: ROOT, out: join(out, "templates"), items })
				.then((zips) => ({ items, results, zips })))))
	.then(({ items, results, zips }) => {
		console.log(`registry built: ${out}/r/{style}/{name}.json (${items.length} items, ${((Date.now() - started) / 1000).toFixed(1)} s)`);
		results.forEach(report);
		console.log(`  templates: ${zips.map((zip) => zip.name).join(", ")} → ${join(out, "templates")}/`);
	})
	.catch((error) => {
		console.error(error.stack || error.message);
		process.exitCode = 1;
	});
