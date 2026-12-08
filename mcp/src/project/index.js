// get_project_context: what a qrp-shadcdn app's own files say about its
// setup. Versions declared and installed, how many copies of qrp's core are
// installed, components.json (style, @qrp registry), jsconfig paths, and the
// Tailwind stylesheet (theme, look CSS, the @source line that lets Tailwind
// see the package's classes). Every finding comes with the fix.
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import commands from "../commands/index.js";

const PACKAGE = "@nemanjan00/qrp-shadcdn";
const QRP = "@nemanjan00/qrp";
const WATCHED = [QRP, PACKAGE, "tailwindcss", "@tailwindcss/vite", "@tailwindcss/cli", "@tailwindcss/postcss", "vite", "tw-animate-css", "react"];
const LOCKFILES = [["pnpm-lock.yaml", "pnpm"], ["yarn.lock", "yarn"], ["bun.lock", "bun"], ["bun.lockb", "bun"], ["package-lock.json", "npm"]];
const CSS_GUESSES = ["src/style.css", "src/index.css", "src/main.css", "src/app.css", "src/styles.css", "style.css", "index.css", "app/globals.css"];
const SOURCE_DIRS = ["src", "app", "lib", "components"];
const MAX_FILES = 800;
const LOOKS = ["vega", "nova", "maia", "lyra", "mira", "luma", "sera", "rhea"];

const readJson = (path) => readFile(path, "utf8").then((body) => JSON.parse(body), () => null);
const readText = (path) => readFile(path, "utf8").catch(() => null);

/** JS/TS files under the app's source folders, skipping node_modules and build output. */
const sourceFiles = (root) => {
	const found = [];
	const visit = (dir) => {
		if(found.length >= MAX_FILES) {
			return Promise.resolve();
		}
		return readdir(dir, { withFileTypes: true }).catch(() => []).then((entries) => entries.reduce((previous, entry) => previous.then(() => {
			if(["node_modules", "dist", "build", ".git", ".next", "coverage"].includes(entry.name)) {
				return undefined;
			}
			const path = join(dir, entry.name);
			if(entry.isDirectory()) {
				return visit(path);
			}
			if(/\.(m?js|jsx|ts|tsx|html)$/.test(entry.name) && found.length < MAX_FILES) {
				found.push(path);
			}
			return undefined;
		}), Promise.resolve()));
	};
	const dirs = SOURCE_DIRS.map((dir) => join(root, dir)).filter((dir) => existsSync(dir));
	return dirs.reduce((previous, dir) => previous.then(() => visit(dir)), Promise.resolve())
		.then(() => (existsSync(join(root, "index.html")) ? found.concat([join(root, "index.html")]) : found));
};

/** Installed copies of a package: node_modules/<name> and one level of nesting. */
const installedCopies = (root, name) => {
	const top = join(root, "node_modules", name, "package.json");
	const nestedParents = (dir) => readdir(dir, { withFileTypes: true }).catch(() => []).then((entries) => entries
		.filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
		.flatMap((entry) => (entry.name.startsWith("@") ? [{ scope: join(dir, entry.name) }] : [{ pkg: join(dir, entry.name) }])));
	return nestedParents(join(root, "node_modules"))
		.then((parents) => Promise.all(parents.map((parent) => (parent.scope
			? readdir(parent.scope, { withFileTypes: true }).catch(() => []).then((entries) => entries.filter((entry) => entry.isDirectory()).map((entry) => join(parent.scope, entry.name)))
			: Promise.resolve([parent.pkg])))))
		.then((lists) => lists.flat().map((dir) => join(dir, "node_modules", name, "package.json")).filter((path) => existsSync(path)))
		.then((nested) => (existsSync(top) ? [top] : []).concat(nested))
		.then((paths) => Promise.all(paths.map((path) => readJson(path).then((pkg) => ({ path: relative(root, dirname(path)), version: pkg ? pkg.version : null })))));
};

/** The look a style names: base-nova → nova, new-york → null. */
const lookOf = (style) => {
	const match = /^(?:radix|base)-(\w+)$/.exec(style || "");
	return match && LOOKS.includes(match[1]) ? match[1] : null;
};

/** What a Tailwind v4 stylesheet sets up for qrp-shadcdn. */
const readCss = (root, cssPath) => readText(join(root, cssPath)).then((css) => {
	if(css === null) {
		return { file: cssPath, exists: false };
	}
	const imports = Array.from(css.matchAll(/@import\s+["']([^"']+)["'][^;]*;/g)).map((match) => match[1]);
	const sources = Array.from(css.matchAll(/@source\s+(not\s+)?["']([^"']+)["']/g)).filter((match) => !match[1]).map((match) => {
		const absolute = resolve(dirname(join(root, cssPath)), match[2]);
		return { line: `@source "${match[2]}"`, path: match[2], resolves: existsSync(absolute), qrpShadcdn: absolute.split(sep).join("/").includes(`node_modules/${PACKAGE}`) };
	});
	return {
		file: cssPath,
		exists: true,
		tailwind: imports.includes("tailwindcss") || /@import\s+["']tailwindcss["']/.test(css),
		sourceNone: /@import\s+["']tailwindcss["']\s+source\(none\)/.test(css),
		twAnimate: imports.includes("tw-animate-css"),
		theme: imports.includes(`${PACKAGE}/theme.css`),
		prebuilt: imports.includes(`${PACKAGE}/qrp-shadcdn.css`),
		lookCss: imports.map((spec) => (new RegExp(`^${PACKAGE}/styles/(\\w+)\\.css$`).exec(spec) || [])[1]).filter(Boolean),
		darkVariant: /@custom-variant\s+dark/.test(css),
		sources
	};
});

// A quoted "@nemanjan00/qrp-shadcdn" specifier, or one of its subpaths.
const PACKAGE_SPECIFIER = /["'](@nemanjan00\/qrp-shadcdn(?:\/[^"']*)?)["']/g;

/** Whether a source names the package's JavaScript (its stylesheets do not count). */
const importsPackageJs = (body) => Array.from(body.matchAll(PACKAGE_SPECIFIER)).some((match) => !match[1].endsWith(".css"));

/** Look imports and CDN usage found in the app's own sources. */
const scanSources = (root) => sourceFiles(root).then((files) => Promise.all(files.map((file) => readText(file).then((body) => ({ file: relative(root, file), body: body || "" })))))
	.then((files) => ({
		scanned: files.length,
		lookImports: Array.from(new Set(files.flatMap((file) => Array.from(file.body.matchAll(new RegExp(`${PACKAGE.replace("/", "\\/")}/styles/(\\w+)\\.js`, "g"))).map((match) => match[1])))),
		cdn: files.filter((file) => /cdn\.jsdelivr\.net\/npm\/@nemanjan00\/qrp|esm\.sh\/@nemanjan00\/qrp|unpkg\.com\/@nemanjan00\/qrp/.test(file.body)).map((file) => file.file),
		prebuiltCss: files.some((file) => file.body.includes(`${PACKAGE}/qrp-shadcdn.css`)),
		// Files that import the package's JavaScript (ejected components import only qrp).
		packageImports: files.filter((file) => importsPackageJs(file.body)).map((file) => file.file),
		react: files.filter((file) => /from\s+["']react["']/.test(file.body)).map((file) => file.file).slice(0, 5)
	}));

/**
 * Reads the project at `cwd`.
 * @param {object} options
 * @param {string} options.cwd
 * @param {object} [options.data] the snapshot, for the package version it describes
 */
const context = (options) => {
	const root = resolve(options.cwd);
	return Promise.all([
		readJson(join(root, "package.json")),
		readJson(join(root, "components.json")),
		readJson(join(root, "jsconfig.json")),
		readJson(join(root, "tsconfig.json")),
		Promise.all(WATCHED.map((name) => installedCopies(root, name).then((copies) => [name, copies]))),
		scanSources(root),
		readJson(join(root, "node_modules", PACKAGE, "package.json"))
	]).then(([pkg, config, jsconfig, tsconfig, copies, scan, installedPkg]) => {
		// The entry points the installed release exports ("@nemanjan00/qrp-shadcdn/reui", …).
		const installedEntries = installedPkg && installedPkg.exports ? Object.keys(installedPkg.exports).map((key) => (key === "." ? PACKAGE : `${PACKAGE}/${key.slice(2)}`)) : null;
		const declared = Object.assign({}, (pkg || {}).dependencies, (pkg || {}).devDependencies, (pkg || {}).peerDependencies);
		const installed = Object.fromEntries(copies);
		const versions = Object.fromEntries(WATCHED.map((name) => [name, {
			declared: declared[name] || null,
			installed: (installed[name][0] || {}).path === `node_modules/${name}` ? installed[name][0].version : null
		}]).filter(([, entry]) => entry.declared || entry.installed));
		const lockfile = LOCKFILES.find(([file]) => existsSync(join(root, file)));
		const packageManager = lockfile ? lockfile[1] : "npm";
		const own = config || {};
		const style = own.style || null;
		const cssPath = (own.tailwind && own.tailwind.css) || CSS_GUESSES.find((guess) => existsSync(join(root, guess))) || null;
		const paths = ((jsconfig || tsconfig || {}).compilerOptions || {}).paths || {};
		const registryUrl = typeof (own.registries || {})["@qrp"] === "string" ? own.registries["@qrp"] : ((own.registries || {})["@qrp"] || {}).url || null;
		return (cssPath ? readCss(root, cssPath) : Promise.resolve(null)).then((css) => {
			const issues = [];
			const add = (severity, code, message, fix) => issues.push({ severity, code, message, fix });
			// qrp and qrp-shadcdn pinned to the release the snapshot describes.
			const core = commands.corePackages(options.data);
			if(!pkg) {
				add("error", "no-package-json", `No package.json in ${root}.`, "Run the tool with the app's root as `cwd`.");
			}
			if(pkg && !declared[PACKAGE]) {
				add("warning", "no-qrp-shadcdn", `${PACKAGE} is not a dependency.`, `npm install ${core.join(" ")}, or \`npx shadcn@latest add @qrp/qrp-setup\`.`);
			}
			if(pkg && !declared[QRP] && declared[PACKAGE]) {
				add("error", "no-qrp", `${QRP} is not a dependency; qrp-shadcdn needs it as a peer.`, `npm install ${core[0]}`);
			}
			const qrpCopies = installed[QRP];
			if(qrpCopies.length > 1) {
				add("error", "two-qrp-copies", `${qrpCopies.length} copies of ${QRP} are installed (${qrpCopies.map((copy) => `${copy.path}@${copy.version}`).join(", ")}). Copies do not share reactivity: bindings silently stop updating.`, `Align the versions so the package manager dedupes them (npm dedupe; npm ls ${QRP}).`);
			}
			if(scan.cdn.length && declared[PACKAGE]) {
				add("error", "cdn-and-npm", `qrp or qrp-shadcdn is loaded from a CDN in ${scan.cdn.join(", ")} while the npm package is installed: that is two copies of qrp's core.`, "Import from the npm packages only.");
			}
			// The registry's examples import each ReUI primitive from its own entry (`/reui/rating`).
			if(installedEntries && !installedEntries.includes(`${PACKAGE}/reui/rating`)) {
				add("warning", "old-release", `The installed ${PACKAGE}@${installedPkg.version} has no per-primitive "/reui/<name>" entries${installedEntries.includes(`${PACKAGE}/reui`) ? "" : ", no \"/reui\" entry and no looks (styles/<look>.js)"}: the registry's c-* examples and blocks import "${PACKAGE}/reui/<name>" and will not resolve.`, `Install a release that exports "${PACKAGE}/reui/<name>" (newer than ${installedPkg.version}), or an \`npm pack\` of the repository.`);
			}
			if(scan.react.length) {
				add("info", "react-in-project", `React is imported in ${scan.react.join(", ")}. qrp-shadcdn components are not React components.`, "Mount qrp-shadcdn with qrp's mount()/el(), not JSX.");
			}
			if(declared[PACKAGE] && !versions.tailwindcss && !scan.prebuiltCss && !(css && css.prebuilt)) {
				add("warning", "no-tailwind", "No tailwindcss dependency and no prebuilt qrp-shadcdn.css import: the components will render unstyled.", "npm install -D tailwindcss @tailwindcss/vite, or import \"@nemanjan00/qrp-shadcdn/qrp-shadcdn.css\" for the prebuilt stylesheet.");
			}
			if(css && css.exists && !css.prebuilt) {
				if(!css.tailwind) {
					add("warning", "css-no-tailwind", `${css.file} does not @import "tailwindcss".`, `Start ${css.file} with @import "tailwindcss";`);
				}
				if(!css.theme) {
					add("error", "css-no-theme", `${css.file} does not import the theme tokens.`, `@import "${PACKAGE}/theme.css";`);
				}
				if(!css.twAnimate) {
					add("warning", "css-no-tw-animate", `${css.file} does not import tw-animate-css: overlays will not animate.`, "@import \"tw-animate-css\"; (npm install tw-animate-css)");
				}
				const qrpSources = css.sources.filter((source) => source.qrpShadcdn);
				// An app of ejected components only needs none: Tailwind scans its own files.
				if(!qrpSources.length && scan.packageImports.length) {
					add("error", "missing-source", `${css.file} has no @source for ${PACKAGE}, which ${scan.packageImports.slice(0, 3).join(", ")} import. Tailwind does not scan node_modules, so the components' classes are never generated.`, `@source "${relative(dirname(join(root, css.file)), join(root, "node_modules", PACKAGE)).split(sep).join("/")}";`);
				}
				qrpSources.filter((source) => !source.resolves).forEach((source) => add("error", "source-not-found", `${css.file}: ${source.line} points at a path that does not exist (relative to the stylesheet).`, `@source "${relative(dirname(join(root, css.file)), join(root, "node_modules", PACKAGE)).split(sep).join("/")}";`));
			}
			if(cssPath && css && !css.exists) {
				add("warning", "css-missing", `components.json names ${cssPath}, which does not exist.`, "Fix tailwind.css in components.json.");
			}
			const configLook = lookOf(style);
			const looks = Array.from(new Set(scan.lookImports.concat(configLook ? [configLook] : [])));
			if(looks.length > 1) {
				add("warning", "several-looks", `More than one look is in use (${looks.join(", ")}). One look applies at a time.`, "Pick one look: the components.json style, the styles/<look>.js import and the styles/<look>.css import should agree.");
			}
			scan.lookImports.filter((look) => css && css.exists && !css.lookCss.includes(look)).forEach((look) => add("error", "look-css-missing", `The app imports styles/${look}.js but ${css.file} does not import styles/${look}.css (tokens, font, radius).`, `@import "${PACKAGE}/styles/${look}.css";`));
			if(config) {
				if(!registryUrl) {
					add("info", "no-qrp-registry", "components.json has no \"@qrp\" registry, so `npx shadcn add @qrp/<name>` cannot resolve items.", `"registries": { "@qrp": "${commands.HOMEPAGE}r/{style}/{name}.json" }`);
				}
				if(own.tsx !== false) {
					add("warning", "tsx-not-false", "components.json should set \"tsx\": false for a JavaScript app.", "\"tsx\": false");
				}
				if(!paths["@/*"]) {
					add("warning", "no-jsconfig-paths", "No jsconfig.json/tsconfig.json with \"@/*\" paths: the shadcn CLI stops with \"Failed to load jsconfig.json\".", JSON.stringify(commands.jsconfigJson()));
				}
			}
			const shipped = options.data ? options.data.package.version : null;
			return {
				root,
				packageManager,
				versions,
				installedEntries,
				snapshotDescribes: shipped ? `${PACKAGE}@${shipped} (the API this server answers with)` : null,
				qrpCopies,
				componentsJson: config ? { style, look: configLook, registry: registryUrl, tsx: own.tsx, tailwindCss: (own.tailwind || {}).css || null, iconLibrary: own.iconLibrary || null } : null,
				jsconfigPaths: Boolean(paths["@/*"]),
				css,
				looks: { configured: configLook, imported: scan.lookImports },
				sourcesScanned: scan.scanned,
				issues,
				suggestedComponentsJson: config ? null : commands.componentsJson(style, options.data ? options.data.homepage : null)
			};
		});
	});
};

export default {
	lookOf,
	installedCopies,
	readCss,
	context
};
