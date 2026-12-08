// Build the docs site (tools/docs) into site/, next to the demo and the
// registry: /docs, /components, /patterns, /blocks, /templates, the preview
// frames, the .md twin of every page, llms.txt and llms-full.txt.
// bin/build-site.js runs it after the demo and the registry; run it alone
// after a site build to iterate on the docs.
//
// Run: npm run build:docs [-- --out <dir>]
import path from "node:path";
import docs from "../tools/docs/src/build/index.js";

const DEFAULT_OUT = "site";

const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const out = path.resolve(outIndex === -1 ? DEFAULT_OUT : args[outIndex + 1]);

docs.run({ root: path.resolve("."), out, log: (line) => console.log(line) }).catch((error) => {
	console.error(error.stack || error.message);
	process.exitCode = 1;
});
