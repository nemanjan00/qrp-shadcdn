// Writes tools/registry/data/examples.json: the title, description and
// gallery metadata (label, order, group…) of every ReUI example, from the
// ReUI registry index tools/reui-port fetched (snapshots/, gitignored). The
// registry build reads the checked-in copy, so the site builds without it.
// Usage: node tools/registry/bin/example-meta.js
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SNAPSHOT = join(HERE, "../../reui-port/snapshots/registry.json");
const OUT = join(HERE, "../data/examples.json");
const EXAMPLE = /^c-/;

readFile(SNAPSHOT, "utf8")
	.then((body) => JSON.parse(body).items.filter((item) => EXAMPLE.test(item.name)))
	.then((items) => Object.fromEntries(items
		.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
		.map((item) => [item.name, { title: item.title, description: item.description, meta: item.meta || {} }])))
	.then((examples) => mkdir(dirname(OUT), { recursive: true })
		.then(() => writeFile(OUT, `${JSON.stringify(examples, null, "\t")}\n`))
		.then(() => console.log(`[example-meta] ${Object.keys(examples).length} examples → ${OUT}`)))
	.catch((error) => {
		console.error(`[example-meta] ${error.message} (run tools/reui-port's fetch first)`);
		process.exitCode = 1;
	});
