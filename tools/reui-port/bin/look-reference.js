// Installs the React reference app for another ReUI look (reference-<look>/,
// gitignored), so `REUI_STYLE=<look> npm run compare` has an oracle in that
// look. It is reference/ (radix-vega) with:
// - components.json's style set to radix-<look>, so the shadcn CLI installs
//   every ReUI example and stock component in that look;
// - src/index.css's tokens and fonts set to the look's preset (the theme
//   `shadcn init` applies for it, fetched by tools/styles);
// - node_modules hard-linked from reference/ (no download; the CLI's own
//   installs land in the copy), plus the look's fonts.
// The examples are installed by bin/fetch.js, the same CLI path as reference/.
// Then every stock component and ReUI primitive the app holds is re-added
// from tools/styles' cache (the snapshot styles/data/<look>.js is extracted
// from), so the oracle and the qrp side read the same registry version:
// shadcn's sources change upstream, and an install a few hours later than the
// extraction otherwise compares the look against newer classes.
//
// Usage: node bin/look-reference.js <look> [--sample | name...]
//   --sample  every family's first example + every button/card/input/select one
//   (nothing)  every free example, like reference/
//   --pin      only re-pin the installed components to the snapshot
import { spawn } from "node:child_process";
import { cp, mkdir, readFile, writeFile, access, readdir, rm } from "node:fs/promises";
import { join, basename } from "node:path";
import look from "../src/look/index.js";
import store from "../src/store/index.js";
import sources from "../../styles/src/sources/index.js";

const ROOT = store.paths.ROOT;
const BASE = join(ROOT, "reference");
const COPIED = [
	"index.html", "LICENSE-REUI.md", "package.json", "package-lock.json",
	"tsconfig.json", "tsconfig.app.json", "tsconfig.node.json", "vite.config.ts", "public",
	"src/App.tsx", "src/main.tsx", "src/harness", "src/lib", "src/hooks", "src/components/theme-provider.tsx"
];
// Stock shadcn families whose every example the sample covers.
const STOCK_FAMILIES = ["button", "card", "input", "select"];

const args = process.argv.slice(2);
const target = args[0];
const sample = args.includes("--sample");
const pinOnly = args.includes("--pin");
// The CLI version that applies the pinned items (bin/fetch.js installs with latest).
const SHADCN_CLI = "shadcn@latest";
const names = args.slice(1).filter((arg) => !arg.startsWith("--"));

const exists = (path) => access(path).then(() => true, () => false);

const run = (command, commandArgs, options) => new Promise((resolve, reject) => {
	const child = spawn(command, commandArgs, { stdio: "inherit", ...options });
	child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`))));
});

/** Every family's first example, plus every example of STOCK_FAMILIES. */
const sampleNames = () => readdir(join(ROOT, "ported/examples")).then((files) => {
	const ported = files.filter((file) => file.endsWith(".js")).map((file) => file.slice(0, -3));
	const familyOf = (name) => name.replace(/^c-/, "").replace(/-\d+$/, "");
	const numberOf = (name) => Number(name.match(/-(\d+)$/)[1]);
	const first = Object.values(ported.reduce((acc, name) => {
		const family = familyOf(name);
		return { ...acc, [family]: !acc[family] || numberOf(name) < numberOf(acc[family]) ? name : acc[family] };
	}, {}));
	const stock = ported.filter((name) => STOCK_FAMILIES.includes(familyOf(name)));
	return [...new Set(first.concat(stock))].sort();
});

const copyApp = (dir) => Promise.all(COPIED.map((path) => cp(join(BASE, path), join(dir, path), { recursive: true })))
	.then(() => readFile(join(BASE, "components.json"), "utf8"))
	.then((body) => writeFile(join(dir, "components.json"), body.replace(/"style": "[^"]+"/, `"style": "radix-${target}"`)));

// reference/'s index.css with the look's preset tokens and fonts.
const writeCss = (dir) => sources.theme(target).then((theme) => {
	const fontNames = (theme.registryDependencies || []).filter((name) => name.startsWith("font-"));
	return Promise.all(fontNames.map((name) => sources.font(target, name))).then((fonts) => ({ theme, fonts: fonts.filter(Boolean) }));
}).then(({ theme, fonts }) => readFile(join(BASE, "src/index.css"), "utf8").then((css) => {
	const family = (variable) => (fonts.find((font) => font.font.variable === variable) || { font: {} }).font.family;
	const imports = fonts.map((font) => `@import "${font.font.dependency}";`).join("\n");
	// Swap the values of the preset's tokens inside one block (`:root {` / `.dark {`).
	const swapBlock = (text, selector, vars) => text.replace(new RegExp(`(\\n${selector.replace(".", "\\.")} \\{)([^}]*)\\}`), (all, head, body) => head +
		body.replace(/(--([a-z0-9-]+):\s*)([^;]+);/g, (line, prefix, name, value) => `${prefix}${vars[name] !== undefined ? vars[name] : value};`) + "}");
	const swapped = swapBlock(swapBlock(css, ":root", theme.cssVars.light || {}), ".dark", theme.cssVars.dark || {});
	return swapped
		.replace("@import \"@fontsource-variable/inter\";", imports)
		.replace(/--font-sans: [^;]+;/, `--font-sans: ${family("--font-sans") || "'Inter Variable', sans-serif"};`)
		.replace(/--font-heading: [^;]+;/, `--font-heading: ${family("--font-heading") || "var(--font-sans)"};`);
})).then((css) => writeFile(join(dir, "src/index.css"), css));

const linkModules = (dir) => exists(join(dir, "node_modules")).then((done) => (done
	? null
	: run("cp", ["-al", join(BASE, "node_modules"), join(dir, "node_modules")])));

// After the CLI's installs (npm prunes packages package.json doesn't list).
const linkFonts = (dir) => {
	const fontsDir = join(ROOT, "node_modules/@fontsource-variable");
	return readdir(fontsDir).then((fonts) => mkdir(join(dir, "node_modules/@fontsource-variable"), { recursive: true })
		.then(() => Promise.all(fonts.map((font) => exists(join(dir, "node_modules/@fontsource-variable", font))
			.then((there) => (there ? null : run("cp", ["-al", join(fontsDir, font), join(dir, "node_modules/@fontsource-variable", font)])))))));
};

// A cached registry item as a local file the shadcn CLI can add: without its
// dependencies, which the CLI would fetch live (they are pinned on their own).
const localItem = (dir, key, item) => {
	const file = join(dir, ".pinned", `${key}.json`);
	const pinned = { ...item, registryDependencies: [], dependencies: [] };
	return writeFile(file, JSON.stringify(pinned)).then(() => file);
};

// The cached items for what the app holds: stock ui files by name, ReUI
// items by their target files.
const pinnedItems = (dir) => {
	const style = `radix-${target}`;
	const stock = readdir(join(dir, "src/components/ui")).then((files) => files.filter((file) => file.endsWith(".tsx"))
		.map((file) => basename(file, ".tsx")))
		.then((names) => Promise.all(names.map((name) => sources.shadcnItem(style, name).then((item) => (item ? { key: `ui-${name}`, item } : null)))));
	const reui = sources.reuiNames().then((names) => Promise.all(names.map((name) => sources.reuiItem(style, name).then((item) => {
		const targets = item && item.files ? item.files.map((file) => file.target).filter(Boolean) : [];
		return targets.length ? Promise.all(targets.map((one) => exists(join(dir, "src", one))))
			.then((found) => (found.some(Boolean) ? { key: `reui-${name}`, item } : null)) : null;
	}))));
	return Promise.all([stock, reui]).then(([a, b]) => a.concat(b).filter(Boolean));
};

const pinToSnapshot = (dir) => mkdir(join(dir, ".pinned"), { recursive: true })
	.then(() => pinnedItems(dir))
	.then((items) => Promise.all(items.map(({ key, item }) => localItem(dir, key, item))))
	.then((files) => {
		console.log(`[look-reference] ${target}: pinning ${files.length} component(s) to tools/styles' snapshot`);
		return run("npx", ["-y", SHADCN_CLI, "add", "-y", "-o", ...files], { cwd: dir });
	})
	.then(() => rm(join(dir, ".pinned"), { recursive: true, force: true }));

const fetchExamples = (dir, list) => run("node", [join(ROOT, "bin/fetch.js"), ...list], {
	cwd: ROOT,
	env: { ...process.env, REUI_REFERENCE: dir }
});

if (!look.LOOKS.includes(target) || target === look.REFERENCE_LOOK) {
	console.error(`usage: node bin/look-reference.js <look> [--sample | name...]; look is one of ${look.LOOKS.filter((one) => one !== look.REFERENCE_LOOK).join(", ")} (${look.REFERENCE_LOOK} is reference/)`);
	process.exit(1);
}

const dir = look.referenceFor(target);

const install = () => mkdir(dir, { recursive: true })
	.then(() => copyApp(dir))
	.then(() => writeCss(dir))
	.then(() => linkModules(dir))
	.then(() => (sample ? sampleNames() : names))
	.then((list) => {
		console.log(`[look-reference] ${target}: installing ${list.length ? list.length : "every"} example(s) into ${dir}`);
		return fetchExamples(dir, list);
	})
	.then(() => linkFonts(dir));

(pinOnly ? Promise.resolve() : install())
	.then(() => pinToSnapshot(dir))
	.then(() => console.log(`[look-reference] ${target}: done. Compare with REUI_STYLE=${target} npm run compare`))
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	});
