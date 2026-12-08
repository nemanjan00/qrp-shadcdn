// Regenerates ported/lib/tabler.js: the Tabler icons (MIT) the shadcn block
// ports import from @tabler/icons-react, as qrp components with the same
// markup. Names are read from the fetched reference blocks.
// Usage: node bin/tabler.js
import { readFile, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import store from "../src/store/index.js";

const require = createRequire(join(store.paths.ROOT, "package.json"));
const outline = require("@tabler/icons/tabler-nodes-outline.json");
const filled = require("@tabler/icons/tabler-nodes-filled.json");
const TARGET = join(store.paths.ROOT, "ported/lib/tabler.js");
const TABLER_IMPORT = /import \{([^}]*)\} from "@tabler\/icons-react"/g;

const kebab = (n) => n.replace(/^Icon/, "").replace(/([a-z0-9])([A-Z])/g, "$1-$2").replace(/([A-Z])([A-Z][a-z])/g, "$1-$2").replace(/([a-zA-Z])(\d)/g, "$1-$2").toLowerCase();
const isFilled = (n) => n.endsWith("Filled");
const nodeOf = (n) => (isFilled(n) ? filled[kebab(n.replace(/Filled$/, ""))] : outline[kebab(n)]);

const usedNames = () => readdir(store.paths.EXAMPLES.reference, { recursive: true })
	.then((files) => Promise.all(files.filter((file) => file.endsWith(".tsx")).map((file) => readFile(join(store.paths.EXAMPLES.reference, file), "utf8"))))
	.then((sources) => Array.from(new Set(sources.flatMap((source) => Array.from(source.matchAll(TABLER_IMPORT), (match) => match[1].split(",").map((name) => name.trim()).filter((name) => /^Icon\w+$/.test(name))).flat()))).sort());

usedNames()
	.then((names) => {
		const found = names.filter((n) => nodeOf(n));
		const missing = names.filter((n) => !nodeOf(n));
		if (missing.length) {
			throw new Error(`no tabler node for: ${missing.join(" ")}`);
		}
		const entries = found.map((n) => `\t${n}: ["${kebab(n)}", ${isFilled(n)}, ${JSON.stringify(nodeOf(n).map(([t, a]) => [t, Object.fromEntries(Object.entries(a).filter(([k]) => k !== "key"))]))}]`);
		const out = `// Tabler icons (https://tabler.io/icons, MIT, Copyright (c) 2020-2024 Paweł Kuna) that the
// shadcn block ports use, drawn with the markup @tabler/icons-react produces:
// <svg class="tabler-icon tabler-icon-<name> …">. Path data from @tabler/icons'
// tabler-nodes-outline.json; regenerate when a ported block needs another.
import { el } from "@nemanjan00/qrp";
import { cn } from "@nemanjan00/qrp-shadcdn";

const OUTLINE = {
	xmlns: "http://www.w3.org/2000/svg",
	width: "24",
	height: "24",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "2",
	"stroke-linecap": "round",
	"stroke-linejoin": "round"
};
const FILLED = { xmlns: "http://www.w3.org/2000/svg", width: "24", height: "24", viewBox: "0 0 24 24", fill: "currentColor", stroke: "none" };

const NODES = {
${entries.join(",\n")}
};

const tablerIcon = ([slug, isFilled, node]) => (props = {}) => {
	const rest = Object.fromEntries(Object.entries(props).filter(([key]) => key !== "class"));
	return el("svg", { ...(isFilled ? FILLED : OUTLINE), ...rest, class: cn(\`tabler-icon tabler-icon-\${slug}\`, props.class) },
		...node.map(([tag, attributes]) => el(tag, attributes)));
};

${found.map((n) => `export const ${n} = tablerIcon(NODES.${n});`).join("\n")}
`;
		return writeFile(TARGET, out).then(() => console.log(`[tabler] ${found.length} icons`));
	})
	.catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
