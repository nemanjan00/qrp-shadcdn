// Build the distribution shipped on npm and served by jsDelivr.
//
// Like shadcdn, everything lands in ONE ES module — dist/qrp-shadcdn.js — so a
// page needs a single import:
//
//   import { Button, state, mount } from "https://cdn.jsdelivr.net/npm/@nemanjan00/qrp-shadcdn/+esm";
//
// qrp's CORE stays EXTERNAL (a bare `@nemanjan00/qrp` import). That is not an
// optimization, it is a correctness requirement: reactivity lives in qrp's
// module state, so the components and the app must share one copy of the core.
// jsDelivr's +esm rewrites the bare import to its own qrp URL; bundlers dedupe it.
//
// qrp SUBPATHS (html, behaviors) are inlined instead, with their internal
// `./qrp.js` import redirected to that same external core. Importing them as
// `@nemanjan00/qrp/html` would be wrong on jsDelivr: its +esm bundles every
// subpath with a private copy of the core, splitting reactivity in two.
//
// dist/qrp-shadcdn.css is compiled by Tailwind from the component sources: the
// theme tokens, preflight, and exactly the utilities the components use.
//
// Run: npm run build   (also runs automatically on `npm pack` / `npm publish`)

import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import process from "node:process";
import { execFileSync } from "node:child_process";

const OUTDIR = "dist";
const ENTRY = "index.js";
const JS_OUT = `${OUTDIR}/qrp-shadcdn.js`;
const CSS_IN = "styles/qrp-shadcdn.css";
const CSS_OUT = `${OUTDIR}/qrp-shadcdn.css`;
const TAILWIND = "node_modules/.bin/tailwindcss";
const THEME_SCRIPT_OUT = `${OUTDIR}/tailwind-theme.js`;
const THEME_SOURCES = ["node_modules/tw-animate-css/dist/tw-animate.css", "styles/theme.css"];

const kb = (bytes) => (bytes / 1024).toFixed(1) + " KB";
const gzip = (buf) => zlib.gzipSync(buf, { level: 9 }).length;

const report = (file) => {
	const buf = fs.readFileSync(file);

	console.log(`  ${file.padEnd(26)} ${kb(buf.length).padStart(9)}  ${kb(gzip(buf)).padStart(9)} gzip`);
};

// Inside qrp's dist/, `./qrp.js` / `../qrp.js` IS the core: keep it external.
const shareQrpCore = {
	name: "share-qrp-core",
	setup: (build) => {
		// Exactly the bare specifier — esbuild's `external` option would also
		// externalize every `@nemanjan00/qrp/*` subpath.
		build.onResolve({ filter: /^@nemanjan00\/qrp$/ }, () => ({ path: "@nemanjan00/qrp", external: true }));

		build.onResolve({ filter: /^\.\.?\/(\.\.\/)*qrp\.js$/ }, (args) => {
			if(!args.importer.includes(path.join("@nemanjan00", "qrp", "dist"))) {
				return undefined;
			}

			return { path: "@nemanjan00/qrp", external: true };
		});
	}
};

// Write via a temp file + rename so concurrent builds never see a torn file.
const writeAtomic = (file, contents) => {
	const temp = `${file}.${process.pid}.tmp`;

	fs.writeFileSync(temp, contents);
	fs.renameSync(temp, file);
};

const buildJs = () => esbuild.build({
	entryPoints: [ENTRY],
	outfile: JS_OUT,
	write: false,
	bundle: true,
	format: "esm",
	target: "es2020",
	minify: true,
	sourcemap: true,
	sourcesContent: true,
	legalComments: "inline",
	plugins: [shareQrpCore]
}).then((result) => result.outputFiles.forEach((file) => writeAtomic(file.path, file.contents)));

const buildCss = () => {
	const temp = `${CSS_OUT}.${process.pid}.tmp`;

	execFileSync(TAILWIND, ["-i", CSS_IN, "-o", temp, "--minify"], { stdio: ["ignore", "ignore", "inherit"] });
	fs.renameSync(temp, CSS_OUT);
};

// For pages using Tailwind's browser build (no build step, any utility class):
// it compiles only inline <style type="text/tailwindcss"> and cannot @import
// files, so ship the theme + tw-animate-css as a script that injects that tag.
const buildThemeScript = () => {
	const css = THEME_SOURCES.map((file) => fs.readFileSync(file, "utf8")).join("\n");
	const script = [
		"/* qrp-shadcdn theme for the Tailwind browser build. Includes tw-animate-css (MIT, Luca Bosin). */",
		"(function () {",
		"\tvar style = document.createElement(\"style\");",
		"\tstyle.type = \"text/tailwindcss\";",
		`\tstyle.textContent = ${JSON.stringify(css)};`,
		"\tdocument.head.appendChild(style);",
		"})();",
		""
	].join("\n");

	writeAtomic(THEME_SCRIPT_OUT, script);
};

fs.mkdirSync(OUTDIR, { recursive: true });

// Fail the build if anything but the bare core is imported from qrp.
const verifyImports = () => {
	const code = fs.readFileSync(JS_OUT, "utf8");
	const imports = [...code.matchAll(/(?<![\w"'`$])from\s*"([^"]+)"/g)].map((match) => match[1]);
	const stray = imports.filter((spec) => spec !== "@nemanjan00/qrp");

	if(stray.length > 0) {
		throw new Error(`bundle must import only "@nemanjan00/qrp", found: ${[...new Set(stray)].join(", ")}`);
	}
};

buildJs()
	.then(() => {
		verifyImports();
		buildCss();
		buildThemeScript();

		console.log("built:");
		report(JS_OUT);
		report(CSS_OUT);
		report(THEME_SCRIPT_OUT);
	})
	.catch((error) => {
		console.error(error);
		process.exit(1);
	});
