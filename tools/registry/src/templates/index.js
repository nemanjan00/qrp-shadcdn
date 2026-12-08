// The template downloads a template item's meta.download points at
// (templates/<name>.zip on the site): the same standalone copy
// `npm run templates -- pack` makes in tools/shadcn-blocks (the template's
// folder, its blocks vendored into src/blocks/, which its vite.config.js
// aliases as @blocks/), packed here so the site build needs no tool installs.
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { join, posix } from "node:path";
import zip from "../zip/index.js";

// Copied into a packed template: everything but installs and builds.
const SKIP = new Set(["node_modules", "dist", ".dist", "blocks"]);
const BLOCK_IMPORT = /from "@blocks\/([\w-]+)\.js"/g;

/** Files of a folder, recursively, as paths relative to it ("/"-separated). */
const filesOf = (root, folder) => readdir(join(root, folder), { withFileTypes: true })
	.then((entries) => Promise.all(entries.filter((entry) => !SKIP.has(entry.name)).map((entry) => {
		const path = posix.join(folder, entry.name);
		return entry.isDirectory() ? filesOf(root, path) : [path];
	})))
	.then((lists) => lists.flat());

const packOne = (root, out, item) => {
	const folder = item.meta.path;
	const name = posix.basename(folder);
	return filesOf(root, folder)
		.then((paths) => Promise.all(paths.map((path) => readFile(join(root, path)).then((data) => ({ name: `${name}/${posix.relative(folder, path)}`, data })))))
		.then((own) => {
			const sources = own.filter((entry) => entry.name.endsWith(".js")).map((entry) => entry.data.toString("utf8"));
			const blocks = Array.from(new Set(sources.flatMap((code) => Array.from(code.matchAll(BLOCK_IMPORT), (match) => match[1])))).filter((block) => block !== "lib").sort();
			const vendored = blocks.map((block) => `blocks/${block}.js`).concat(["blocks/lib/lucide.js"]);
			return Promise.all(vendored.map((path) => readFile(join(root, path)).then((data) => ({ name: `${name}/src/${path}`, data }))))
				.then((files) => own.concat(files, [{
					name: `${name}/src/blocks/README.md`,
					data: `Blocks from qrp-shadcdn (MIT), vendored by bin/build-registry.js: ${blocks.join(", ")}.\n`
				}]));
		})
		.then((entries) => writeFile(join(out, `${name}.zip`), zip.create(entries)).then(() => ({ name, path: join(out, `${name}.zip`), files: entries.length })));
};

const templates = {
	/**
	 * Packs every template item's download.
	 * @param {object} options
	 * @param {string} options.root the repository
	 * @param {string} options.out where the zips go (site/templates)
	 * @param {object[]} options.items registry items (templates have meta.kind "template")
	 * @returns {Promise<Array<{name: string, path: string, files: number}>>}
	 */
	pack: (options) => {
		const list = options.items.filter((item) => item.meta && item.meta.kind === "template");
		return mkdir(options.out, { recursive: true })
			.then(() => Promise.all(list.map((item) => packOne(options.root, options.out, item))));
	}
};

export default templates;
