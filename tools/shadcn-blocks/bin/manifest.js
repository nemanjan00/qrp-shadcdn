// Writes blocks/manifest.json: registry metadata for every block (qrp-shadcdn's
// own in blocks/, and the shadcn/ui ports in tools/shadcn-blocks/ported/),
// the shared icon helper and the templates. The format is documented in
// blocks/README.md; a registry builder turns each item into a shadcn
// registry-item.json.
// Usage: node bin/manifest.js [--check]   (--check: exit 1 if the file is stale)
import { readFile, readdir, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import registry from "../src/registry/index.js";
import store from "../src/store/index.js";
import templates from "../src/templates/index.js";

const { REPO, BLOCKS } = templates.paths;
const MANIFEST = join(BLOCKS, "manifest.json");
const PORTED = store.paths.EXAMPLES.qrp;
const PACKAGE = "@nemanjan00/qrp-shadcdn";
const REUI = `${PACKAGE}/reui`;
const QRP = "@nemanjan00/qrp";
const LUCIDE_ITEM = "lucide-icon";
// Optional peer dependencies of the package: a block needs one when a part it
// imports pulls it in (found by walking the package source's imports).
const OPTIONAL_PEERS = ["@tanstack/table-core", "@tanstack/virtual-core", "date-fns", "@date-fns/tz", "libphonenumber-js", "shiki"];
const SHADCN_LICENSE = "MIT (shadcn/ui, Copyright (c) 2023 shadcn)";
const OWN_LICENSE = "MIT (qrp-shadcdn)";
const IMPORT = /^import\s+(?:\{([^}]*)\}|[\w$]+)?\s*(?:from\s+)?"([^"]+)";/gm;

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");

const rel = (path) => relative(REPO, path);
const humanize = (name) => name.replace(/-/g, " ").replace(/^\w/, (char) => char.toUpperCase()).replace(/ (\d+)$/, " $1");

/** Every `import … from "x"` of a source: [{ names, source }]. */
const importsOf = (code) => Array.from(code.matchAll(IMPORT), (match) => ({
	names: (match[1] || "").split(",").map((entry) => entry.trim().split(/\s+as\s+/)[0]).filter(Boolean),
	source: match[2]
}));

// --- which optional peers each package export needs ---------------------------

/** export name → file, for one package entry folder (components/ or reui/). */
const exportFiles = (folder) => readdir(join(REPO, folder))
	.then((files) => Promise.all(files.filter((file) => file.endsWith(".js") && file !== "index.js")
		.map((file) => readFile(join(REPO, folder, file), "utf8").then((code) => Array.from(code.matchAll(/^export (?:const|function) (\w+)/gm), (match) => [match[1], join(REPO, folder, file)])))))
	.then((lists) => Object.fromEntries(lists.flat()));

/** Optional peers a source file reaches through its relative imports. */
const peersOf = (file, seen = new Set()) => {
	if (seen.has(file)) {
		return Promise.resolve([]);
	}
	seen.add(file);
	return readFile(file, "utf8").then((code) => {
		const imports = importsOf(code);
		const direct = imports.map((entry) => entry.source).filter((source) => OPTIONAL_PEERS.includes(source));
		const local = imports.filter((entry) => entry.source.startsWith(".")).map((entry) => join(file, "..", entry.source));
		return Promise.all(local.map((path) => peersOf(path, seen))).then((nested) => Array.from(new Set(direct.concat(nested.flat()))));
	}, () => []);
};

// --- one block ------------------------------------------------------------------

/**
 * npm dependencies and registry dependencies of a block's files.
 * @param {string[]} files  absolute paths
 * @param {Record<string, string>} exportsMap  package export → source file
 */
const dependenciesOf = (files, exportsMap) => Promise.all(files.map((file) => readFile(file, "utf8")))
	.then((sources) => {
		const imports = sources.flatMap(importsOf);
		const bare = imports.filter((entry) => !entry.source.startsWith(".") && !entry.source.startsWith("@blocks/"));
		const packages = bare.map((entry) => (entry.source === REUI ? PACKAGE : entry.source.split("/").slice(0, entry.source.startsWith("@") ? 2 : 1).join("/")));
		const used = bare.filter((entry) => entry.source === PACKAGE || entry.source === REUI).flatMap((entry) => entry.names);
		const usesIcons = imports.some((entry) => /lib\/lucide\.js$/.test(entry.source));
		return Promise.all(Array.from(new Set(used.map((name) => exportsMap[name]).filter(Boolean))).map((file) => peersOf(file)))
			.then((peers) => ({
				dependencies: Array.from(new Set(packages.concat(peers.flat(), packages.includes(PACKAGE) ? [QRP] : []))).sort(),
				registryDependencies: usesIcons ? [LUCIDE_ITEM] : []
			}));
	});

/** The JSDoc header of an original block: @block, @title, @description, @categories. */
const headerOf = (code, file) => {
	const tag = (name) => {
		const match = code.match(new RegExp(`@${name}\\s+([^\\n]+)`));
		if (!match) {
			throw new Error(`${rel(file)}: missing @${name} in the header comment`);
		}
		return match[1].trim();
	};
	return { name: tag("block"), title: tag("title"), description: tag("description"), categories: tag("categories").split(",").map((entry) => entry.trim()) };
};

const originalItems = (exportsMap) => readdir(BLOCKS)
	.then((files) => files.filter((file) => file.endsWith(".js")).sort())
	.then((files) => Promise.all(files.map((file) => {
		const path = join(BLOCKS, file);
		return readFile(path, "utf8").then((code) => {
			const header = headerOf(code, path);
			if (`${header.name}.js` !== file) {
				throw new Error(`${file}: @block says ${header.name}`);
			}
			return dependenciesOf([path], exportsMap).then((deps) => ({
				name: header.name,
				type: "registry:block",
				title: header.title,
				description: header.description,
				categories: header.categories,
				...deps,
				files: [{ path: rel(path), type: "registry:block", target: `blocks/${file}` }],
				meta: { source: "qrp-shadcdn", license: OWN_LICENSE, preview: `blocks/${header.name}` }
			}));
		});
	})));

/** Files of a ported shadcn block, with their install targets. */
const portedFiles = (name) => store.listExamples("qrp").then((names) => {
	if (!names.includes(name)) {
		return [];
	}
	return readdir(join(PORTED, name), { recursive: true })
		.then((files) => files.filter((file) => file.endsWith(".js")).sort().map((file) => join(PORTED, name, file)))
		.catch(() => [join(PORTED, `${name}.js`)]);
});

const portedItems = (exportsMap) => Promise.all([registry.getBlocksMap(), store.listExamples("qrp")])
	.then(([shadcn, names]) => Promise.all(names.map((name) => portedFiles(name).then((files) => {
		const source = shadcn[name] || {};
		return dependenciesOf(files, exportsMap).then((deps) => ({
			name,
			type: "registry:block",
			title: humanize(name),
			description: source.description || "",
			categories: source.categories || [],
			...deps,
			files: files.map((file) => ({ path: rel(file), type: file.endsWith("index.js") || files.length === 1 ? "registry:block" : "registry:component", target: `blocks/${relative(PORTED, file)}` })),
			meta: { source: "shadcn", upstream: `https://ui.shadcn.com/r/styles/${source.style || registry.style}/${name}.json`, license: SHADCN_LICENSE, preview: `ported/${name}` }
		}));
	}))));

const libItems = () => [{
	name: LUCIDE_ITEM,
	type: "registry:lib",
	title: "Lucide icon helper",
	description: "Draws a `lucide` icon node as lucide-react's <svg> markup; `icons({ Bell })` turns nodes into icon components.",
	categories: ["lib"],
	dependencies: [PACKAGE, QRP, "lucide"],
	registryDependencies: [],
	files: [
		{ path: "blocks/lib/lucide.js", type: "registry:lib", target: "blocks/lib/lucide.js" },
		// The shadcn ports import it from one level up (lib/lucide.js next to blocks/).
		{ path: "tools/reui-port/ported/lib/lucide.js", type: "registry:lib", target: "lib/lucide.js" }
	],
	meta: { source: "qrp-shadcdn", license: OWN_LICENSE }
}];

const templateItems = () => templates.list().then((names) => Promise.all(names.map((name) => Promise.all([templates.metaOf(name), templates.blocksOf(name)])
	.then(([meta, blocks]) => ({
		name: `template-${name}`,
		type: "registry:item",
		title: meta.title,
		description: meta.description,
		categories: ["template"].concat(meta.categories || []),
		dependencies: [],
		registryDependencies: blocks.concat([LUCIDE_ITEM]),
		files: [],
		meta: {
			source: "qrp-shadcdn",
			kind: "template",
			license: OWN_LICENSE,
			path: `templates/${name}`,
			screenshot: meta.screenshot,
			download: `templates/${name}.zip`
		}
	})))));

Promise.all([exportFiles("components"), exportFiles("reui")])
	.then(([components, reui]) => ({ ...components, ...reui }))
	.then((exportsMap) => Promise.all([originalItems(exportsMap), portedItems(exportsMap), libItems(), templateItems()]))
	.then(([originals, ported, libs, templateList]) => {
		const manifest = {
			$schema: "./manifest.schema.json",
			name: "qrp-shadcdn",
			homepage: "https://qrp-shadcdn.onrender.com/",
			version: 1,
			items: libs.concat(originals, ported, templateList)
		};
		const body = `${JSON.stringify(manifest, null, "\t")}\n`;
		return readFile(MANIFEST, "utf8").catch(() => "").then((current) => {
			if (checkOnly) {
				console.log(current === body ? "[manifest] up to date" : "[manifest] stale: run node bin/manifest.js");
				process.exitCode = current === body ? 0 : 1;
				return null;
			}
			return writeFile(MANIFEST, body).then(() => {
				console.log(`[manifest] ${rel(MANIFEST)}: ${libs.length} lib, ${originals.length} original blocks, ${ported.length} shadcn ports, ${templateList.length} templates`);
			});
		});
	})
	.catch((error) => {
		console.error(error.message);
		process.exitCode = 1;
	});
