// Everything the registry serves, as item specs: which source files each item
// is made of and where each one lands in an app. The resolver (src/resolve)
// follows the files' imports from here.
//
// Install layout (relative to the app's source root; `src/` is prepended by
// the shadcn CLI when the app has one), fixed so relative imports between
// items always resolve:
//
//   components/ui/<name>.js          a stock component, ejected
//   components/reui/<name>.js        a ReUI primitive, ejected (+ its <name>.*.js parts)
//   components/examples/<name>.js    a ReUI example (c-*)
//   lib/qrp-shadcdn/utils/*.js       qrp-shadcdn's helpers, for ejected components
//   lib/qrp-shadcdn/icons/index.js   the icons the components draw
//   lib/lucide.js, lib/tabler.js…    the icon helpers examples and blocks use
//   blocks/<name>.js | blocks/<name>/…   a block (manifest targets)
//   templates/<name>/main.js         a template's app, mounting its blocks
import { readFile, readdir } from "node:fs/promises";
import { join, basename } from "node:path";
import { LOOKS } from "../../../../styles/classes.js";

// Stock component names ReUI reuses: the ReUI item gets a prefix.
const REUI_COLLISIONS = ["alert", "badge"];
// utils/ files that only utils/index.js imports ship in the same item.
const UTILS_CORE = ["utils/index.js", "utils/merge.js", "utils/style-hook.js"];
const EXAMPLES = "tools/reui-port/ported/examples";
const EXAMPLE_META = "tools/registry/data/examples.json";
const MANIFEST = "blocks/manifest.json";
const SHADCN_LICENSE = "MIT (shadcn/ui, Copyright (c) 2023 shadcn)";
const REUI_LICENSE = "MIT (ReUI, Copyright (c) 2025 Keenthemes Inc)";
const OWN_LICENSE = "MIT (qrp-shadcdn)";
// Icon helpers: several copies in the repo, one item each in the registry.
const ICON_LIBS = [
	{
		name: "lucide-icon",
		title: "Lucide icon helper",
		description: "Draws a `lucide` icon node with lucide-react's <svg> markup; `icons({ Bell })` turns nodes into icon components.",
		content: "blocks/lib/lucide.js",
		aliases: ["tools/reui-port/ported/lib/lucide.js", "tools/shadcn-blocks/ported/lib/lucide.js"],
		target: "lib/lucide.js"
	},
	{
		name: "remixicon-icon",
		title: "Remix Icon helper",
		description: "The Remix Icons the examples draw, with @remixicon/react's <svg> markup (Remix Icon License 1.0).",
		content: "tools/reui-port/ported/lib/remixicon.js",
		aliases: [],
		target: "lib/remixicon.js"
	},
	{
		name: "tabler-icon",
		title: "Tabler icon helper",
		description: "The Tabler icons the shadcn block ports draw, with @tabler/icons-react's <svg> markup (MIT).",
		content: "tools/shadcn-blocks/ported/lib/tabler.js",
		aliases: [],
		target: "lib/tabler.js"
	}
];

// The item every installed item depends on: the packages and the app
// stylesheet lines a qrp-shadcdn app needs, in each look.
const SETUP = "qrp-setup";
const SETUP_DEPENDENCIES = ["@nemanjan00/qrp", "@nemanjan00/qrp-shadcdn", "tw-animate-css"];
// Relative to the app's stylesheet (components.json "tailwind.css"): the
// usual src/style.css of Vite. docs/registry.md says when to change it.
const SETUP_SOURCE = "../node_modules/@nemanjan00/qrp-shadcdn";
// styles/<look>.css names the fonts it uses: "npm install @fontsource-variable/x …".
const LOOK_FONTS = /npm install ((?:@fontsource-variable\/[\w-]+\s*)+)/;

const titleOf = (name) => name.replace(/-/g, " ").replace(/^\w/, (char) => char.toUpperCase());

const jsFiles = (root, folder) => readdir(join(root, folder))
	.then((files) => files.filter((file) => file.endsWith(".js") && !file.endsWith(".d.ts")).sort());

const readJson = (root, path, fallback) => readFile(join(root, path), "utf8")
	.then((body) => JSON.parse(body), () => fallback);

/** First JSDoc / line comment of a component file, as its description. */
const descriptionOf = (code) => {
	const block = code.match(/^\/\*\*([\s\S]*?)\*\//);
	if(!block) {
		return "";
	}
	return block[1].split("\n")
		.map((line) => line.replace(/^\s*\*\s?/, "").trim())
		.filter((line) => line && !line.startsWith("http"))
		.join(" ")
		.replace(/^[\w/.-]+\.js\s+[—-]\s+/, "")
		.trim();
};

/**
 * A file of an item.
 * @param {string} source repo-relative path
 * @param {string} target install path (app source root)
 * @param {string} type registry file type
 * @param {object} [extra] kind (look rewriting: ui, reui, usage), reuiItem, content
 */
const file = (source, target, type, extra = {}) => Object.assign({ source, target, type, kind: "usage" }, extra);

// --- eject: stock components, ReUI primitives, the helpers they import -------

const helperItems = (root) => jsFiles(root, "utils").then((files) => {
	const core = {
		name: "qrp-utils",
		type: "registry:lib",
		title: "qrp-shadcdn utils",
		description: "part(), variants(), cn() and the other helpers every ejected component builds on.",
		files: UTILS_CORE.map((path) => file(path, `lib/qrp-shadcdn/${path}`, "registry:lib", { kind: "ui" }))
	};
	const others = files.map((name) => `utils/${name}`).filter((path) => !UTILS_CORE.includes(path)).map((path) => ({
		name: `qrp-${basename(path, ".js")}`,
		type: "registry:lib",
		title: `qrp-shadcdn ${basename(path, ".js")} helpers`,
		description: `qrp-shadcdn's ${path}, for ejected components.`,
		files: [file(path, `lib/qrp-shadcdn/${path}`, "registry:lib", { kind: "ui" })]
	}));
	const icons = {
		name: "qrp-icons",
		type: "registry:lib",
		title: "qrp-shadcdn icons",
		description: "The lucide icons the components draw (ISC).",
		files: [file("icons/index.js", "lib/qrp-shadcdn/icons/index.js", "registry:lib", { kind: "ui" })]
	};
	return [core].concat(others, [icons]).map((item) => Object.assign(item, { categories: ["lib", "eject"], meta: { source: "qrp-shadcdn", license: OWN_LICENSE, kind: "eject" } }));
});

const componentItems = (root) => jsFiles(root, "components").then((files) => Promise.all(files.map((name) => {
	const path = `components/${name}`;
	const slug = basename(name, ".js");
	return readFile(join(root, path), "utf8").then((code) => ({
		name: slug,
		type: "registry:ui",
		title: titleOf(slug),
		description: descriptionOf(code) || `qrp-shadcdn's ${titleOf(slug)}, ejected: the source, to own and edit.`,
		categories: ["ui", "eject"],
		files: [file(path, `components/ui/${name}`, "registry:ui", { kind: "ui" })],
		meta: { source: "qrp-shadcdn", license: OWN_LICENSE, kind: "eject", upstream: `https://ui.shadcn.com/docs/components/${slug}` }
	}));
})));

/** reui/<name>.js plus its reui/<name>.<part>.js files, one item. */
const reuiItems = (root) => jsFiles(root, "reui").then((files) => {
	const mains = files.filter((name) => name !== "index.js" && basename(name, ".js").indexOf(".") === -1);
	return Promise.all(mains.map((name) => {
		const slug = basename(name, ".js");
		const parts = files.filter((other) => other.startsWith(`${slug}.`) && other !== name);
		const itemName = REUI_COLLISIONS.includes(slug) ? `reui-${slug}` : slug;
		return readFile(join(root, "reui", name), "utf8").then((code) => ({
			name: itemName,
			type: "registry:ui",
			title: `${titleOf(slug)} (ReUI)`,
			description: descriptionOf(code) || `ReUI's ${titleOf(slug)}, ported to qrp, ejected.`,
			categories: ["reui", "eject"],
			files: [name].concat(parts).map((one) => file(`reui/${one}`, `components/reui/${one}`, "registry:ui", { kind: "reui", reuiItem: slug })),
			meta: { source: "reui", license: REUI_LICENSE, kind: "eject", upstream: `https://reui.io/docs/${slug}` }
		}));
	}));
});

// --- setup -------------------------------------------------------------------

/** The stylesheet lines and packages of one look ("new-york": none of its own). */
const setupFor = (look, fonts) => {
	const lookCss = look === "new-york" ? [] : [`@nemanjan00/qrp-shadcdn/styles/${look}.css`];
	const imports = ["tw-animate-css", "@nemanjan00/qrp-shadcdn/theme.css"].concat(lookCss, fonts);
	const css = imports.reduce((all, one) => Object.assign(all, { [`@import "${one}"`]: {} }), {});
	css[`@source "${SETUP_SOURCE}"`] = {};
	return { css, dependencies: SETUP_DEPENDENCIES.concat(fonts) };
};

const setupItem = (root) => Promise.all(LOOKS.map((look) => readFile(join(root, "styles", `${look}.css`), "utf8")
	.then((css) => {
		const match = css.match(LOOK_FONTS);
		return [look, match ? match[1].trim().split(/\s+/) : []];
	})))
	.then((fonts) => ({
		name: SETUP,
		type: "registry:item",
		title: "qrp-shadcdn setup",
		description: "Installs @nemanjan00/qrp and @nemanjan00/qrp-shadcdn and adds the theme, the look's tokens and font, and the package's @source to your Tailwind stylesheet. Every item depends on it.",
		categories: ["setup"],
		files: [],
		perLook: Object.fromEntries([["new-york", setupFor("new-york", [])]].concat(fonts.map(([look, list]) => [look, setupFor(look, list)]))),
		meta: { source: "qrp-shadcdn", license: OWN_LICENSE, kind: "setup" }
	}));

// --- examples and the icon helpers ------------------------------------------

const iconItems = () => ICON_LIBS.map((lib) => ({
	name: lib.name,
	type: "registry:lib",
	title: lib.title,
	description: lib.description,
	categories: ["lib", "icons"],
	files: [file(lib.content, lib.target, "registry:lib", { kind: "none" })],
	aliases: lib.aliases,
	meta: { source: "qrp-shadcdn", license: OWN_LICENSE }
}));

const exampleItems = (root) => Promise.all([jsFiles(root, EXAMPLES), readJson(root, EXAMPLE_META, {})])
	.then(([files, meta]) => files.map((name) => {
		const slug = basename(name, ".js");
		const info = meta[slug] || {};
		const family = slug.replace(/^c-/, "").replace(/-\d+$/, "");
		return {
			name: slug,
			type: "registry:block",
			title: info.title || titleOf(slug),
			description: info.description || "",
			categories: ["example", family],
			files: [file(`${EXAMPLES}/${name}`, `components/examples/${name}`, "registry:block")],
			meta: Object.assign({}, info.meta, { source: "reui", license: REUI_LICENSE, upstream: `https://reui.io/r/radix-vega/${slug}.json` })
		};
	}));

// --- blocks and templates (blocks/manifest.json) -----------------------------

const blockItems = (manifest) => manifest.items
	.filter((item) => item.type === "registry:block")
	.map((item) => ({
		name: item.name,
		type: "registry:block",
		title: item.title,
		description: item.description,
		categories: item.categories,
		files: item.files.map((entry) => file(entry.path, entry.target, entry.type)),
		meta: Object.assign({}, item.meta)
	}));

const templateItems = (root, manifest) => Promise.all(manifest.items
	.filter((item) => item.meta && item.meta.kind === "template")
	.map((item) => {
		const folder = item.meta.path;
		const slug = basename(folder);
		return readdir(join(root, folder, "src"), { recursive: true })
			.then((files) => files.filter((one) => one.endsWith(".js") && !one.startsWith("blocks")).sort())
			.then((files) => ({
				name: item.name,
				type: "registry:item",
				title: item.title,
				description: item.description,
				categories: item.categories,
				files: files.map((one) => file(`${folder}/src/${one}`, `templates/${slug}/${one}`, "registry:file", { template: true })),
				registryDependencies: item.registryDependencies.filter((name) => name !== "lucide-icon"),
				meta: Object.assign({}, item.meta)
			}));
	}));

const catalog = {
	REUI_COLLISIONS,
	SETUP,

	/**
	 * Every item spec, in registry order: helpers, components, ReUI, icon
	 * helpers, examples, blocks, templates.
	 * @param {string} root the repository
	 * @returns {Promise<object[]>}
	 */
	load: (root) => readJson(root, MANIFEST, { items: [] }).then((manifest) => Promise.all([
		setupItem(root).then((item) => [item]),
		helperItems(root),
		componentItems(root),
		reuiItems(root),
		iconItems(),
		exampleItems(root),
		blockItems(manifest),
		templateItems(root, manifest)
	])).then((groups) => groups.flat()).then((items) => items.map((item) => {
		// Everything an app renders needs the setup; the helpers come with the components.
		if(item.name === SETUP || item.type === "registry:lib") {
			return item;
		}
		return Object.assign({}, item, { registryDependencies: (item.registryDependencies || []).concat([SETUP]) });
	})).then((items) => {
		const seen = new Set();
		items.forEach((item) => {
			if(seen.has(item.name)) {
				throw new Error(`registry item "${item.name}" is defined twice`);
			}
			seen.add(item.name);
		});
		return items;
	}),

	licenses: { SHADCN_LICENSE, REUI_LICENSE, OWN_LICENSE }
};

export default catalog;
