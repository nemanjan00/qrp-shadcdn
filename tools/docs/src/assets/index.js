// The docs site's assets, into <out>/assets/: the page stylesheet and
// script, one Tailwind build and one font stylesheet per look for the
// preview frames, the preview runtime with every example, block and demo as
// a lazy chunk, and each template's live demo.
import { mkdir, writeFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { join, relative, basename } from "node:path";
import { promisify } from "node:util";
import esbuild from "esbuild";

const run = promisify(execFile);
const LOOKS = ["new-york", "vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];
// The fonts each look's stylesheet names (styles/<look>.css); new-york and the
// page chrome use Inter, like the harness the ports were checked in.
const FONTS = {
	"new-york": ["inter"],
	vega: ["inter"],
	nova: ["geist"],
	maia: ["figtree"],
	lyra: ["jetbrains-mono"],
	mira: ["inter"],
	luma: ["inter"],
	sera: ["noto-sans", "playfair-display"],
	rhea: ["inter"]
};
// Folders whose classes the preview frames need, relative to the repository.
const PREVIEW_SOURCES = [
	"components", "reui", "icons", "utils", "blocks", "demo/demos",
	"tools/reui-port/ported", "tools/shadcn-blocks/ported", "tools/shadcn-blocks/frames.json",
	"templates/saas-dashboard/src", "templates/admin-crud/src", "templates/marketing-landing/src",
	"templates/auth-flow/src", "templates/settings/src", "templates/ai-chat/src",
	"tools/docs/client/preview"
];
const CACHE = "tools/docs/.cache";
const TAILWIND = "node_modules/.bin/tailwindcss";
const ALIASES = [
	[/^@nemanjan00\/qrp-shadcdn$/, "index.js"],
	[/^@nemanjan00\/qrp-shadcdn\/reui$/, "reui/index.js"],
	[/^@nemanjan00\/qrp-shadcdn\/reui\/([a-z0-9-]+)$/, "reui/$1.js"],
	[/^@blocks\/(.+)$/, "blocks/$1"]
];

const posixPath = (path) => path.split("\\").join("/");

// --- CSS ------------------------------------------------------------------------------

/** The Tailwind input of one look's preview stylesheet. */
const previewInput = (root, cacheDir, look) => {
	const rel = (path) => posixPath(relative(cacheDir, join(root, path)));
	return [
		"@import \"tailwindcss\" source(none);",
		"@import \"tw-animate-css\";",
		`@import "${rel("styles/theme.css")}";`,
		look === "new-york" ? "" : `@import "${rel(`styles/${look}.css`)}";`,
		...PREVIEW_SOURCES.map((path) => `@source "${rel(path)}";`),
		look === "new-york" ? "" : `@source "${rel(`styles/data/${look}.js`)}";`,
		look === "new-york" ? "@theme inline {\n\t--font-sans: \"Inter Variable\", sans-serif;\n}" : "",
		"@layer base {\n\thtml {\n\t\t@apply font-sans;\n\t}\n}",
		""
	].filter((line) => line !== "").join("\n");
};

const tailwind = (root, input, output) => run(join(root, TAILWIND), ["-i", input, "-o", output, "--minify"], { cwd: root, maxBuffer: 1 << 26 });

/** The fonts a look uses, bundled with their files by esbuild. */
const fontsCss = (root, out, cacheDir) => Promise.all(LOOKS.map((look) => {
	const input = join(cacheDir, `fonts-${look}.css`);
	const body = FONTS[look].map((font) => `@import "@fontsource-variable/${font}/index.css";`).join("\n");
	return writeFile(input, body).then(() => esbuild.build({
		entryPoints: { [`fonts-${look}`]: input },
		outdir: join(out, "assets"),
		bundle: true,
		minify: true,
		loader: { ".woff2": "file", ".woff": "file" },
		assetNames: "fonts/[name]-[hash]",
		absWorkingDir: root,
		nodePaths: [join(root, "node_modules")],
		logLevel: "warning"
	}));
}));

/**
 * Every stylesheet: the page chrome's and one per look for the previews.
 * @returns {Promise<void>}
 */
const css = (root, out) => {
	const cacheDir = join(root, CACHE);
	return mkdir(cacheDir, { recursive: true })
		.then(() => Promise.all(LOOKS.map((look) => writeFile(join(cacheDir, `preview-${look}.css`), previewInput(root, cacheDir, look)))))
		.then(() => Promise.all([
			tailwind(root, join(root, "tools/docs/css/site.css"), join(out, "assets/site.css")),
			...LOOKS.map((look) => tailwind(root, join(cacheDir, `preview-${look}.css`), join(out, `assets/preview-${look}.css`))),
			fontsCss(root, out, cacheDir)
		]));
};

// --- JS -------------------------------------------------------------------------------

/**
 * Resolves the package's own name to its source, `@blocks/` to blocks/, and
 * every other bare import from the repository root, so files under tools/
 * and templates/ share the root's single copy of qrp and lucide.
 */
const resolveFromRoot = (root) => ({
	name: "resolve-from-root",
	setup: (build) => {
		build.onResolve({ filter: /^[^./]/ }, (args) => {
			if(args.pluginData && args.pluginData.fromRoot) {
				return undefined;
			}
			const alias = ALIASES.find(([pattern]) => pattern.test(args.path));
			if(alias) {
				return { path: join(root, args.path.replace(alias[0], alias[1])), sideEffects: /^@blocks\//.test(args.path) ? undefined : false };
			}
			return build.resolve(args.path, { kind: args.kind, resolveDir: root, pluginData: { fromRoot: true } });
		});
		// The demo page's demos register themselves on import.
		build.onResolve({ filter: /^\// }, (args) => (args.path.includes(`${join(root, "demo")}/`) ? { path: args.path, sideEffects: true } : undefined));
		build.onResolve({ filter: /^\.\/[\w-]+\.js$/ }, (args) => (args.importer.includes(`${join(root, "demo")}/`) ? { path: join(args.resolveDir, args.path), sideEffects: true } : undefined));
	}
});

const lazy = (path, then) => `() => import(${JSON.stringify(path)})${then ? `.then(${then})` : ""}`;

/** The generated preview entry: the item table handed to client/preview's start(). */
const previewEntry = (root, model) => {
	const items = [];
	model.examples.forEach((example) => {
		items.push(`${JSON.stringify(example.name)}: { kind: "example", load: ${lazy(join(root, example.file), "(m) => m.default")} }`);
	});
	model.blocks.forEach((block) => {
		items.push(`${JSON.stringify(block.name)}: { kind: "block", frame: ${JSON.stringify(block.frame ? { outer: block.frame.outer, inner: block.frame.inner } : null)}, load: ${lazy(join(root, block.entry), "(m) => m.default")} }`);
	});
	model.components.filter((component) => component.demo).forEach((component) => {
		const demo = component.demo;
		const registry = JSON.stringify(join(root, "demo/demos/registry.js"));
		items.push(`${JSON.stringify(demo.id)}: { kind: "demo", load: ${lazy(join(root, demo.file), `() => import(${registry})`)}.then((m) => m.demos.find((d) => d.name === ${JSON.stringify(demo.name)}).build) }`);
	});
	const looks = LOOKS.filter((look) => look !== "new-york").map((look) => `${JSON.stringify(look)}: ${lazy(join(root, `styles/${look}.js`))}`);
	return [
		`import { start } from ${JSON.stringify(join(root, "tools/docs/client/preview/index.js"))};`,
		"start({",
		`\tlooks: {\n\t\t${looks.join(",\n\t\t")}\n\t},`,
		`\titems: {\n\t\t${items.join(",\n\t\t")}\n\t}`,
		"});",
		""
	].join("\n");
};

/**
 * One esbuild run with code splitting: the page script, the preview runtime
 * and the template demos share chunks (and one qrp core per page).
 * @returns {Promise<Object<string, string>>} entry name → published path
 */
const js = (root, out, model) => {
	const cacheDir = join(root, CACHE);
	const entry = join(cacheDir, "preview-entry.js");
	const templates = model.templates.reduce((all, template) => Object.assign(all, { [`template-${template.slug}`]: join(root, template.entry) }), {});
	return writeFile(entry, previewEntry(root, model))
		.then(() => esbuild.build({
			entryPoints: Object.assign({ docs: join(root, "tools/docs/client/docs/index.js"), preview: entry }, templates),
			outdir: join(out, "assets"),
			bundle: true,
			splitting: true,
			format: "esm",
			target: "es2020",
			minify: true,
			metafile: true,
			legalComments: "none",
			entryNames: "[name]-[hash]",
			chunkNames: "chunks/[name]-[hash]",
			loader: { ".css": "empty" },
			absWorkingDir: root,
			plugins: [resolveFromRoot(root)],
			logLevel: "warning"
		}))
		.then((result) => Object.entries(result.metafile.outputs).reduce((all, [file, info]) => {
			if(!info.entryPoint) {
				return all;
			}
			const name = basename(file).replace(/-[A-Z0-9]+\.js$/, "");
			return Object.assign(all, { [name]: `/${posixPath(relative(out, join(root, file)))}` });
		}, {}));
};

/**
 * Builds every asset.
 * @param {object} options
 * @param {string} options.root the repository
 * @param {string} options.out the site folder
 * @param {object} options.model the content model
 * @returns {Promise<{css: string, fonts: string, js: string, preview: string, templates: Object<string, string>}>}
 */
export const build = (options) => {
	const { root, out, model } = options;
	return Promise.all([mkdir(join(out, "assets"), { recursive: true }), mkdir(join(root, CACHE), { recursive: true })])
		.then(() => Promise.all([js(root, out, model), css(root, out)]))
		.then(([entries]) => ({
			css: "/assets/site.css",
			fonts: "/assets/fonts-new-york.css",
			js: entries.docs,
			preview: entries.preview,
			templates: model.templates.reduce((all, template) => Object.assign(all, { [template.slug]: entries[`template-${template.slug}`] }), {})
		}));
};

/** Removes the generated inputs. */
export const clean = (root) => rm(join(root, CACHE), { recursive: true, force: true });

export { LOOKS };

export default { build, clean, LOOKS };
