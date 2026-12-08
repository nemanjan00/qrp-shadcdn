// Builds qrp-shadcdn's shadcn-compatible registry into the site folder:
// every ReUI example, every stock component and ReUI primitive (ejectable
// source), every block and template, in new-york and the eight looks.
// bin/build-site.js runs it; the site serves it at /r/{style}/{name}.json.
//
//   node bin/build-registry.js                  → site/r/…, site/registry.json, site/templates/*.zip
//   node bin/build-registry.js --out /tmp/reg   → elsewhere
//   node bin/build-registry.js --looks new-york,base-nova
//
// How it works and how to install from it: docs/registry.md and
// tools/registry/README.md.
import { dirname, join, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import build from "../tools/registry/src/build/index.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_OUT = join(ROOT, "site");

const args = process.argv.slice(2);
const option = (name) => {
	const index = args.indexOf(`--${name}`);
	return index === -1 ? null : args[index + 1];
};

Promise.resolve()
	.then(() => build.run({
		root: ROOT,
		out: option("out") ? resolvePath(option("out")) : DEFAULT_OUT,
		looks: build.looksOf(option("looks")),
		log: (line) => console.log(line)
	}))
	.catch((error) => {
		console.error(error.stack || error.message);
		process.exitCode = 1;
	});
