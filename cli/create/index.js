// `npx @nemanjan00/qrp-shadcdn create <template> [dir]`: a new app from one of
// the page templates. It downloads the same zip the docs site offers
// (templates/<name>.zip, packed by tools/registry: the template's Vite
// project with its blocks vendored into src/blocks/) and unpacks it into
// <dir> (default: the current folder, which must be empty).
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, relative, resolve, sep } from "node:path";
import unzip from "../unzip/index.js";

const DEFAULT_TEMPLATES = "https://qrp-shadcdn.onrender.com/templates/{name}.zip";
// A registry URL on the docs site → its template downloads, next to /r/.
const REGISTRY_PATH = /\/r\/\{style\}\/\{name\}\.json$/;
const TEMPLATE_PREFIX = "template-";
// In the zip for the catalog, not for the new app.
const DROPPED = new Set(["template.json", "screenshot.png"]);
// Files a fresh folder may already have (git init, an editor).
const IGNORED_IN_TARGET = new Set([".git", ".DS_Store", ".idea", ".vscode"]);
// Written when the template has no .gitignore of its own.
const GITIGNORE = "node_modules\ndist\n";

/** "@qrp/template-saas-dashboard", "template-saas-dashboard" or "saas-dashboard" → "saas-dashboard". */
const nameOf = (template) => template.replace(/^@qrp\//, "").replace(new RegExp(`^${TEMPLATE_PREFIX}`), "");

/** Where template zips live: --templates, else beside the registry, else the docs site. */
const sourceOf = (options) => {
	if(options.templates) {
		return options.templates;
	}
	if(options.registry && REGISTRY_PATH.test(options.registry)) {
		return options.registry.replace(REGISTRY_PATH, "/templates/{name}.zip");
	}
	return DEFAULT_TEMPLATES;
};

/** The zip's bytes, from a URL or a local path. */
const download = (location) => {
	if(!/^https?:\/\//.test(location)) {
		return readFile(location);
	}
	return fetch(location).then((response) => {
		if(!response.ok) {
			throw new Error(`${location}: ${response.status} ${response.statusText}`);
		}
		return response.arrayBuffer().then((body) => Buffer.from(body));
	});
};

/** An npm package name from a folder name. */
const packageName = (folder) => folder.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[._-]+/, "") || "qrp-app";

const assertEmpty = (target, overwrite) => {
	if(!existsSync(target) || overwrite) {
		return Promise.resolve();
	}
	return readdir(target).then((entries) => {
		const found = entries.filter((entry) => !IGNORED_IN_TARGET.has(entry));
		if(found.length) {
			throw new Error(`${target} is not empty (${found.slice(0, 3).join(", ")}${found.length > 3 ? ", …" : ""}); pick an empty folder or pass --overwrite`);
		}
	});
};

/** Zip entries under "<template>/" → paths inside the target, refusing any that escape it. */
const placed = (entries, target) => entries.map((entry) => {
	const inside = entry.name.split("/").slice(1).join("/");
	const path = resolve(target, inside);
	if(!inside || (path !== target && !path.startsWith(target + sep))) {
		throw new Error(`refusing to unpack ${entry.name}: outside the target folder`);
	}
	return { inside, path, data: entry.data };
}).filter((file) => !DROPPED.has(file.inside));

/** The template's package.json, renamed after the app's folder. */
const renamed = (file, target) => {
	if(file.inside !== "package.json") {
		return file;
	}
	const pkg = JSON.parse(file.data.toString("utf8"));
	const name = packageName(basename(target));
	// Keeps "name" the first key, as npm writes it.
	const next = Object.assign({ name }, pkg, { name });
	return Object.assign({}, file, { data: Buffer.from(`${JSON.stringify(next, null, "\t")}\n`) });
};

const withGitignore = (files, target) => {
	if(files.some((file) => file.inside === ".gitignore")) {
		return files;
	}
	return files.concat([{ inside: ".gitignore", path: resolve(target, ".gitignore"), data: Buffer.from(GITIGNORE) }]);
};

const create = {
	DEFAULT_TEMPLATES,
	nameOf,
	sourceOf,

	/**
	 * Unpacks a template into a folder.
	 * @param {string} template "saas-dashboard" (or "template-saas-dashboard", "@qrp/…")
	 * @param {object} options
	 * @param {string} options.cwd where `dir` is resolved
	 * @param {string} [options.dir] the app's folder (default: cwd, which must be empty)
	 * @param {string} [options.templates] zip location with {name}: a URL or a local path
	 * @param {string} [options.registry] the registry URL (zips are found beside it)
	 * @param {boolean} [options.overwrite] unpack into a folder that has files
	 * @returns {Promise<{name: string, dir: string, files: string[], from: string}>}
	 */
	create: (template, options) => {
		const name = nameOf(template);
		const target = resolve(options.cwd, options.dir || ".");
		const from = sourceOf(options).replace("{name}", name);
		return assertEmpty(target, options.overwrite)
			.then(() => download(from))
			.then((buffer) => withGitignore(placed(unzip.read(buffer), target).map((file) => renamed(file, target)), target))
			.then((files) => Promise.all(files.map((file) => mkdir(dirname(file.path), { recursive: true })
				.then(() => writeFile(file.path, file.data))))
				.then(() => ({ name, dir: relative(options.cwd, target) || ".", files: files.map((file) => file.inside), from })));
	}
};

export default create;
