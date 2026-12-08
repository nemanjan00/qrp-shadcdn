// The fallback installer behind `npx @nemanjan00/qrp-shadcdn add <name>`:
// what `npx shadcn add @qrp/<name>` does with qrp-shadcdn's registry, for a
// project the shadcn CLI will not run in (no jsconfig/tsconfig, no
// components.json, offline mirror…). It reads the same registry JSON:
// follows registryDependencies, writes each file at its target (under src/
// when the app has one), installs the npm dependencies and adds the items'
// stylesheet lines. docs/registry.md has both ways.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { spawn } from "node:child_process";

const DEFAULT_REGISTRY = "https://qrp-shadcdn.onrender.com/r/{style}/{name}.json";
const DEFAULT_STYLE = "new-york";
const NAMESPACE = "@qrp";
const CONFIG = "components.json";
// Stylesheets an app usually has, when components.json does not name one.
const CSS_GUESSES = ["src/style.css", "src/index.css", "src/main.css", "src/app.css", "style.css", "index.css", "app/globals.css"];
// Lockfile → the package manager's add command.
const MANAGERS = [
	["pnpm-lock.yaml", ["pnpm", "add"]],
	["yarn.lock", ["yarn", "add"]],
	["bun.lock", ["bun", "add"]],
	["bun.lockb", ["bun", "add"]],
	["package-lock.json", ["npm", "install"]]
];

const readJson = (path) => readFile(path, "utf8").then((body) => JSON.parse(body), () => null);

/** Registry URL of an item: a full URL as is, "@qrp/x" or "x" through the template. */
const urlOf = (name, options) => {
	if(/^https?:\/\//.test(name)) {
		return name;
	}
	const bare = name.startsWith(`${NAMESPACE}/`) ? name.slice(NAMESPACE.length + 1) : name;
	return options.registry.replace("{style}", options.style).replace("{name}", bare);
};

const fetchItem = (url) => fetch(url).then((response) => {
	if(!response.ok) {
		throw new Error(`${url}: ${response.status} ${response.statusText}`);
	}
	return response.json();
});

/**
 * Items to install, dependencies first, each once.
 * @returns {Promise<object[]>}
 */
const collect = (names, options) => {
	const seen = new Map();
	const visit = (name) => {
		const url = urlOf(name, options);
		if(seen.has(url)) {
			return seen.get(url);
		}
		const pending = fetchItem(url).then((item) => Promise.all((item.registryDependencies || []).map(visit)).then((deps) => deps.flat().concat([item])));
		// A second visit adds nothing; a failure surfaces through the first.
		seen.set(url, pending.then(() => [], () => []));
		return pending;
	};
	return names.reduce((previous, name) => previous.then((done) => visit(name).then((items) => done.concat(items))), Promise.resolve([]))
		.then((items) => items.filter((item, index) => items.findIndex((other) => other.name === item.name) === index));
};

/** Where a file lands: its target, under src/ when the app keeps its code there. */
const pathOf = (file, options) => {
	if(file.target.startsWith("~/")) {
		return join(options.cwd, file.target.slice(2));
	}
	const target = file.target.replace(/^src\//, "");
	return options.srcDir ? join(options.cwd, "src", target) : join(options.cwd, target);
};

const writeFiles = (items, options) => Promise.all(items.flatMap((item) => (item.files || []).map((file) => {
	const path = pathOf(file, options);
	const shown = relative(options.cwd, path);
	if(existsSync(path) && !options.overwrite) {
		return { path: shown, written: false };
	}
	return mkdir(dirname(path), { recursive: true })
		.then(() => writeFile(path, file.content))
		.then(() => ({ path: shown, written: true }));
})));

/**
 * Adds `@import …` / `@source …` lines the stylesheet lacks: imports after
 * its last import, the others after its last `@source` (or with the
 * imports), in the items' order. Tailwind applies `@source` lines in order,
 * so an item's files stay after the `@source not` they come with.
 */
const updateCss = (items, options) => {
	const lines = Array.from(new Set(items.flatMap((item) => Object.keys(item.css || {})).map((rule) => `${rule};`)));
	if(!lines.length) {
		return Promise.resolve([]);
	}
	if(!options.css) {
		return Promise.resolve(lines.map((line) => ({ line, added: false })));
	}
	return readFile(options.css, "utf8").catch(() => "@import \"tailwindcss\";\n").then((css) => {
		const missing = lines.filter((line) => !css.includes(line.slice(0, -1)));
		const rows = css.split("\n");
		const lastOf = (prefix) => rows.reduce((last, row, index) => (row.trim().startsWith(prefix) ? index : last), -1);
		const lastImport = lastOf("@import");
		const lastSource = lastOf("@source");
		const imports = missing.filter((line) => line.startsWith("@import"));
		const others = missing.filter((line) => !line.startsWith("@import"));
		const next = lastSource > lastImport
			? rows.slice(0, lastImport + 1).concat(imports, rows.slice(lastImport + 1, lastSource + 1), others, rows.slice(lastSource + 1)).join("\n")
			: rows.slice(0, lastImport + 1).concat(imports, others, rows.slice(lastImport + 1)).join("\n");
		return writeFile(options.css, next).then(() => lines.map((line) => ({ line, added: missing.includes(line) })));
	});
};

const managerOf = (cwd) => {
	const found = MANAGERS.find(([lockfile]) => existsSync(join(cwd, lockfile)));
	return found ? found[1] : ["npm", "install"];
};

/** npm packages the items need that package.json does not list yet. */
const missingDependencies = (items, cwd) => readJson(join(cwd, "package.json")).then((pkg) => {
	const listed = Object.assign({}, (pkg || {}).dependencies, (pkg || {}).devDependencies, (pkg || {}).peerDependencies);
	const wanted = Array.from(new Set(items.flatMap((item) => item.dependencies || [])));
	return wanted.filter((name) => !listed[name.replace(/(.)@.*$/, "$1")]);
});

const install = (packages, cwd) => {
	if(!packages.length) {
		return Promise.resolve();
	}
	const [command, ...args] = managerOf(cwd);
	return new Promise((resolve, reject) => {
		const child = spawn(command, args.concat(packages), { cwd, stdio: "inherit", shell: process.platform === "win32" });
		child.on("error", reject);
		child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(" ")} exited with ${code}`))));
	});
};

const registry = {
	DEFAULT_REGISTRY,
	urlOf,
	collect,

	/**
	 * The app's settings: components.json's style, "@qrp" registry and
	 * Tailwind stylesheet when it has one, then the flags.
	 * @param {object} flags
	 * @param {string} flags.cwd
	 * @param {string} [flags.style]
	 * @param {string} [flags.registry]
	 * @param {string} [flags.css]
	 * @param {boolean} [flags.overwrite]
	 * @param {boolean} [flags.install]
	 * @returns {Promise<object>}
	 */
	configOf: (flags) => readJson(join(flags.cwd, CONFIG)).then((config) => {
		const own = config || {};
		const css = flags.css || (own.tailwind && own.tailwind.css) || CSS_GUESSES.find((guess) => existsSync(join(flags.cwd, guess)));
		const registries = own.registries || {};
		const entry = registries[NAMESPACE];
		return {
			cwd: flags.cwd,
			style: flags.style || own.style || DEFAULT_STYLE,
			registry: flags.registry || (typeof entry === "string" ? entry : (entry && entry.url)) || DEFAULT_REGISTRY,
			css: css ? join(flags.cwd, css) : null,
			srcDir: existsSync(join(flags.cwd, "src")),
			overwrite: Boolean(flags.overwrite),
			install: flags.install !== false
		};
	}),

	/**
	 * Installs items and what they depend on.
	 * @param {string[]} names "c-badge-1", "@qrp/button" or an item URL
	 * @param {object} options from configOf
	 * @returns {Promise<{items: string[], files: object[], css: object[], packages: string[]}>}
	 */
	add: (names, options) => collect(names, options).then((items) => writeFiles(items, options)
		.then((files) => updateCss(items, options).then((css) => ({ files, css })))
		.then((done) => missingDependencies(items, options.cwd).then((packages) => (options.install ? install(packages, options.cwd) : Promise.resolve())
			.then(() => Object.assign(done, { items: items.map((item) => item.name), packages }))))),

	/**
	 * Items in the registry's index, filtered by a word in name, title or category.
	 * @returns {Promise<object[]>}
	 */
	list: (query, options) => fetchItem(options.registry.replace("{style}", options.style).replace("{name}", "registry"))
		.then((index) => index.items.filter((item) => !query || [item.name, item.title, item.description].concat(item.categories || [])
			.some((text) => String(text || "").toLowerCase().includes(query.toLowerCase()))))
};

export default registry;
