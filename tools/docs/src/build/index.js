// The docs site build: content model (src/content) → assets (src/assets) →
// pages (src/pages) rendered in the layout (src/layout), each written as
// <url>/index.html plus its markdown twin <url>.md, then the preview frame,
// the template demos, search.json, llms.txt, llms-full.txt and sitemap.xml.
import { mkdir, writeFile, copyFile, cp } from "node:fs/promises";
import { join, dirname } from "node:path";
import content from "../content/index.js";
import assets from "../assets/index.js";
import pages from "../pages/index.js";
import layout from "../layout/index.js";
import llms from "../llms/index.js";
import { esc } from "../html/index.js";

// Files the ported examples and blocks load from the site root (/avatars/…, /placeholder.svg).
const PUBLIC = "tools/docs/public";
const LOOK_NAMES = /^(new-york|vega|nova|maia|lyra|mira|luma|sera|rhea)$/;

const write = (path, body) => mkdir(dirname(path), { recursive: true }).then(() => writeFile(path, body));

/** The preview frame page: the look's stylesheet is picked before first paint. */
const previewHtml = (preview) => [
	"<!doctype html>",
	"<html lang=\"en\">",
	"<head>",
	"<meta charset=\"utf-8\">",
	"<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
	"<meta name=\"robots\" content=\"noindex\">",
	"<title>Preview - qrp-shadcdn</title>",
	"<script>(function(){var p=new URLSearchParams(location.search),l=p.get(\"look\")||\"new-york\";if(!" + LOOK_NAMES.toString() + ".test(l))l=\"new-york\";if(p.get(\"theme\")===\"dark\")document.documentElement.classList.add(\"dark\");document.write('<link rel=\"stylesheet\" href=\"/assets/preview-'+l+'.css\"><link rel=\"stylesheet\" href=\"/assets/fonts-'+l+'.css\">')})()</script>",
	`<script type="module" src="${preview}"></script>`,
	"</head>",
	"<body class=\"antialiased\">",
	"<div id=\"root\"></div>",
	"</body>",
	"</html>",
	""
].join("\n");

/** A template's live demo page. */
const templateHtml = (template, script) => [
	"<!doctype html>",
	"<html lang=\"en\">",
	"<head>",
	"<meta charset=\"utf-8\">",
	"<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">",
	`<title>${esc(template.title)} template - qrp-shadcdn</title>`,
	`<meta name="description" content="${esc(template.description)}">`,
	"<script>try{if(new URLSearchParams(location.search).get(\"theme\")===\"dark\")document.documentElement.classList.add(\"dark\")}catch(e){}</script>",
	"<link rel=\"stylesheet\" href=\"/assets/preview-new-york.css\">",
	"<link rel=\"stylesheet\" href=\"/assets/fonts-new-york.css\">",
	`<script type="module" src="${script}"></script>`,
	"</head>",
	"<body class=\"antialiased\">",
	"<div id=\"app\"></div>",
	"</body>",
	"</html>",
	""
].join("\n");

const pagePath = (out, url) => join(out, url, "index.html");
const mdPath = (out, mdUrl) => join(out, mdUrl);

const searchIndex = (list) => JSON.stringify(list.filter((page) => page.search).map((page) => Object.assign({ u: page.url }, page.search, {
	d: page.search.d ? String(page.search.d).slice(0, 140) : undefined
})));

/**
 * Builds the docs site into `out` (next to the demo and the registry).
 * @param {object} options
 * @param {string} options.root the repository
 * @param {string} options.out the site folder
 * @param {(line: string) => void} [options.log]
 * @returns {Promise<{pages: number}>}
 */
export const run = (options) => {
	const log = options.log || (() => {});
	const started = Date.now();
	const { root, out } = options;

	return content.load(root).then((model) => assets.build({ root, out, model }).then((built) => {
		const origin = String(model.pkg.homepage || "").replace(/\/$/, "");
		const site = { homepage: origin, assets: built };
		const list = pages.build(model, site);
		const writes = list.map((page) => Promise.all([
			write(pagePath(out, page.url), layout.render(page, site)),
			page.md ? write(mdPath(out, page.mdUrl), page.md) : null
		]));
		const notFound = list.find((page) => page.url === "/404/");
		return Promise.all(writes.concat([
			write(join(out, "404.html"), layout.render(notFound, site)),
			write(join(out, "preview/index.html"), previewHtml(built.preview)),
			write(join(out, "search.json"), searchIndex(list)),
			write(join(out, "llms.txt"), llms.index(model, origin)),
			write(join(out, "llms-full.txt"), llms.full(model, origin)),
			write(join(out, "sitemap.xml"), llms.sitemap(list, origin)),
			write(join(out, "robots.txt"), llms.robots(origin)),
			cp(join(root, PUBLIC), out, { recursive: true }),
			...model.templates.map((template) => Promise.all([
				write(join(out, "templates", template.slug, "demo/index.html"), templateHtml(template, built.templates[template.slug])),
				mkdir(join(out, "templates", template.slug), { recursive: true }).then(() => copyFile(join(root, template.screenshot), join(out, "templates", template.slug, "screenshot.png")))
			]))
		])).then(() => {
			log(`docs built: ${list.length} pages (+ .md twins), ${model.components.length} components, ${model.examples.length} patterns, ${model.blocks.length} blocks, ${model.templates.length} templates (${((Date.now() - started) / 1000).toFixed(1)} s)`);
			return { pages: list.length };
		});
	})).finally(() => assets.clean(root));
};

export default { run };
