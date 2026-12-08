import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import store from "../store/index.js";

const REPO = join(store.paths.ROOT, "../..");
const TEMPLATES = join(REPO, "templates");
// Folders in templates/ that are not templates.
const NOT_TEMPLATES = new Set(["node_modules", ".dist"]);
const BLOCK_IMPORT = /from "@blocks\/([\w-]+)\.js"/g;

/**
 * The templates in templates/<name>/ and what they are made of.
 */
const templates = {
	paths: { REPO, TEMPLATES, BLOCKS: join(REPO, "blocks") },

	/** Template folder names, sorted. */
	list: () => readdir(TEMPLATES, { withFileTypes: true })
		.then((entries) => entries.filter((entry) => entry.isDirectory() && !NOT_TEMPLATES.has(entry.name)).map((entry) => entry.name).sort()),

	/** Block names a template imports through `@blocks/…`, from its own src files. */
	blocksOf: (name) => {
		const src = join(TEMPLATES, name, "src");
		return readdir(src, { recursive: true })
			.then((files) => Promise.all(files.filter((file) => file.endsWith(".js") && !file.startsWith("blocks")).map((file) => readFile(join(src, file), "utf8"))))
			.then((sources) => Array.from(new Set(sources.flatMap((source) => Array.from(source.matchAll(BLOCK_IMPORT), (match) => match[1])))).sort());
	},

	/** templates/<name>/template.json: title, description, screenshot. */
	metaOf: (name) => readFile(join(TEMPLATES, name, "template.json"), "utf8").then((body) => JSON.parse(body))
};

export default templates;
