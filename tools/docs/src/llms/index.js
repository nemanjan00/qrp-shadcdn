// The plain-text indexes for agents: llms.txt (site map + install rules),
// llms-full.txt (every component, pattern, block and template, one line
// each), sitemap.xml and robots.txt.
import { mdUrlOf } from "../pages/index.js";

const INSTALL_RULE = [
	"Install rule: every item installs with the shadcn CLI as `@qrp/<name>` (`npx shadcn@latest add @qrp/<name>`) once components.json has",
	"`\"registries\": {\"@qrp\": \"{origin}/r/{style}/{name}.json\"}`, `\"tsx\": false` and a jsconfig.json with `@/*` paths (see {origin}/docs/registry.md).",
	"For a pattern or block, `<name>` is the last segment of its URL. Without the shadcn CLI: `npx @nemanjan00/qrp-shadcdn add <name>`.",
	"To import instead: `npm i @nemanjan00/qrp @nemanjan00/qrp-shadcdn`; components come from `@nemanjan00/qrp-shadcdn`, each ReUI primitive from its own entry, `@nemanjan00/qrp-shadcdn/reui/<name>` (the aggregate `/reui` makes a bundler link every optional peer).",
	"Components are plain functions `Component(props?, ...children)` on qrp (no React, no JSX); reactive values are thunks or `[state, \"key\"]` pairs."
].join("\n");

const line = (origin, title, url, text) => `- [${title}](${origin}${url})${text ? `: ${text}` : ""}`;
const count = (n) => n.toLocaleString("en-US");

/**
 * llms.txt: what the site has and where, with the install rules.
 * @param {object} model content model
 * @param {string} origin e.g. https://qrp-shadcdn.onrender.com
 */
export const index = (model, origin) => {
	const listed = model.components.filter((component) => !component.partOf);
	const stock = listed.filter((component) => !component.reui);
	const reui = listed.filter((component) => component.reui);
	return [
		"# qrp-shadcdn",
		"",
		`> shadcn/ui and ReUI for qrp, without React: ${stock.length} shadcn/ui components, ${reui.length} ReUI primitives, ${count(model.examples.length)} patterns (examples), ${model.blocks.length} blocks and ${model.templates.length} templates, in new-york and eight more looks. Plain JavaScript on qrp's reactive core, imported from npm or installed as source from a shadcn registry.`,
		"",
		INSTALL_RULE.replace(/\{origin\}/g, origin),
		"",
		"## Site",
		"",
		line(origin, "Home", "/", "The interactive demo of every stock component."),
		line(origin, "Components", "/components/", `${listed.length} components, each with its API, live examples and install command.`),
		line(origin, "Patterns", "/patterns/", `${count(model.examples.length)} examples in ${model.families.length} categories, ported from ReUI.`),
		line(origin, "Blocks", "/blocks/", `${model.blocks.length} blocks: ${model.blockGroups.map((group) => group.title).join(", ")}.`),
		line(origin, "Templates", "/templates/", `${model.templates.length} full-page starters, downloadable as Vite projects.`),
		line(origin, "Full catalog", "/llms-full.txt", "Every component, pattern, block and template, one line each."),
		line(origin, "Registry index", "/registry.json", "The shadcn registry index (new-york style)."),
		"",
		"## Documentation",
		"",
		"Every page below also answers as markdown at its URL plus `.md` (for example " + `${origin}/docs/get-started.md). So does every component, pattern, block and template page; a component's twin carries its API and an example's twin its source.`,
		"",
		...model.docs.map((doc) => line(origin, doc.title, doc.url, doc.description || "")),
		"",
		`## Components (${stock.length})`,
		"",
		"Import from `@nemanjan00/qrp-shadcdn`.",
		"",
		...stock.map((component) => line(origin, component.title, component.url, component.description)),
		"",
		`## ReUI Primitives (${reui.length})`,
		"",
		"Import each from its own entry, `@nemanjan00/qrp-shadcdn/reui/<name>`. Ported from ReUI by Keenthemes (MIT).",
		"",
		...reui.map((component) => line(origin, component.title, component.url, component.description)),
		"",
		`## Patterns (${count(model.examples.length)})`,
		"",
		`Read a category's twin (for example ${origin}/patterns/data-grid.md) to choose between its examples.`,
		"",
		...model.families.map((family) => line(origin, family.title, family.url, `${family.examples.length} examples`)),
		"",
		`## Blocks (${model.blocks.length})`,
		"",
		...model.blockGroups.flatMap((group) => [
			`### ${group.title} (${group.count})`,
			"",
			...group.categories.map((category) => line(origin, category.title, category.url, `${category.blocks.length} blocks`)),
			""
		]),
		`## Templates (${model.templates.length})`,
		"",
		...model.templates.map((template) => line(origin, template.title, template.url, `${template.description} Download: ${origin}${template.download}`)),
		"",
		"## Licensing",
		"",
		"qrp-shadcdn is MIT. The ReUI primitives and patterns are ported from ReUI by Keenthemes (MIT); the stock components and shadcn blocks from shadcn/ui (MIT). Neither project endorses qrp-shadcdn. See " + `${origin}/docs/credits/.`,
		""
	].join("\n");
};

/** llms-full.txt: one line per item. */
export const full = (model, origin) => [
	"# qrp-shadcdn, full catalog",
	"",
	`> Every component, pattern, block and template, one line each. The index is ${origin}/llms.txt. Every page listed also answers as markdown at its URL plus \`.md\`.`,
	"",
	INSTALL_RULE.replace(/\{origin\}/g, origin),
	"",
	`## Components (${model.components.length})`,
	"",
	...model.components.map((component) => `${line(origin, component.title, component.url, component.description)} Install: \`@qrp/${component.name}\`. Import from \`${component.entry}\`.`),
	"",
	`## Patterns (${model.examples.length})`,
	"",
	...model.families.flatMap((family) => [
		`### ${family.title} (${family.examples.length})`,
		"",
		...family.examples.map((example) => line(origin, `${family.title}: ${example.label}`, example.url, `${example.title} Install: \`@qrp/${example.name}\`.`)),
		""
	]),
	`## Blocks (${model.blocks.length})`,
	"",
	...model.blockGroups.flatMap((group) => group.categories.flatMap((category) => [
		`### ${group.title}: ${category.title} (${category.blocks.length})`,
		"",
		...category.blocks.map((block) => line(origin, block.title, block.url, `${block.description} Install: \`@qrp/${block.name}\`.`)),
		""
	])),
	`## Templates (${model.templates.length})`,
	"",
	...model.templates.map((template) => line(origin, template.title, template.url, `${template.description} Install: \`@qrp/${template.name}\`. Download: ${origin}${template.download}`)),
	""
].join("\n");

/** sitemap.xml of every indexable page. */
export const sitemap = (pages, origin) => [
	"<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
	"<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">",
	`<url><loc>${origin}/</loc></url>`,
	...pages.filter((page) => !page.noIndex).map((page) => `<url><loc>${origin}${page.url}</loc></url>`),
	"</urlset>",
	""
].join("\n");

export const robots = (origin) => `User-agent: *\nAllow: /\nDisallow: /preview/\n\nSitemap: ${origin}/sitemap.xml\n`;

export { mdUrlOf };

export default { index, full, sitemap, robots };
