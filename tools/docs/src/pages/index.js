// Every page of the docs site, built from the content model: the docs pages,
// one page per component, the pattern browser (families and examples), the
// block catalog, the templates, and the index pages. Each page carries its
// HTML body and its markdown twin (served at <url>.md) plus its search entry.
import { dirname, posix } from "node:path";
import { esc, h } from "../html/index.js";
import { render as markdown, codeBlock } from "../markdown/index.js";
import { REPO } from "../layout/index.js";
import w from "../widgets/index.js";

const BLOCK_HEIGHTS = [
	[/^(sidebar|dashboard|authentication)$/, 760],
	[/^charts/, 480],
	[/^calendar$/, 560]
];
const BLOCK_HEIGHT = 600;
const EXAMPLE_HEIGHT = 360;
const CARD_HEIGHT = 300;
const FEATURED = ["data-grid", "event-calendar", "gantt", "cascader", "filters", "kanban", "stepper", "chart"];

/** The markdown twin's URL: "/docs/x/" → "/docs/x.md", "/docs/" → "/docs.md". */
export const mdUrlOf = (url) => `${url.replace(/\/$/, "")}.md`;

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
const blockHeight = (category) => (BLOCK_HEIGHTS.find(([pattern]) => pattern.test(category)) || [null, BLOCK_HEIGHT])[1];

/**
 * Collects a page's content as parts with HTML and markdown side by side, so
 * the page and its twin cannot drift.
 * @param {(href: string) => string} link link rewriter for markdown
 */
const builder = (link) => {
	const ids = new Set();
	const headings = [];
	const parts = [];
	const api = {
		markdown: (source) => {
			const rendered = markdown(source, { ids, link });
			headings.push(...rendered.headings);
			parts.push({ html: h("div", { class: "md-content" }, rendered.html), md: source });
			return api;
		},
		html: (html, md = "") => {
			parts.push({ html, md });
			return api;
		},
		done: () => ({
			html: parts.map((part) => part.html).join("\n"),
			md: parts.map((part) => part.md).filter(Boolean).join("\n\n").replace(/\n{3,}/g, "\n\n").trim() + "\n",
			headings
		})
	};
	return api;
};

const pageHeader = (title, description, mdUrl, extra = "") => h("div", { class: "mb-6 space-y-3" },
	h("div", { class: "flex flex-wrap items-start justify-between gap-3" },
		h("h1", { class: "text-3xl font-semibold tracking-tight" }, esc(title)),
		mdUrl ? w.markdownActions(mdUrl) : ""),
	description ? h("p", { class: "max-w-3xl text-base text-balance text-muted-foreground" }, esc(description)) : "",
	extra);

const sourceBadge = (reui) => h("span", { class: w.badge("outline", "font-normal") }, reui ? "ReUI primitive" : "shadcn/ui");

/**
 * Builds every page.
 * @param {object} model the content model (src/content)
 * @param {object} site homepage, root
 * @returns {object[]} pages
 */
export const build = (model, site) => {
	const abs = (url) => (url.startsWith("/") ? `${site.homepage}${url}` : url);
	const docFiles = new Map(model.docs.map((doc) => [doc.file, doc.url]));
	const componentsByName = new Map(model.components.map((component) => [component.name, component]));
	const blocksByName = new Map(model.blocks.map((block) => [block.name, block]));
	const familiesBySlug = new Map(model.families.map((family) => [family.slug, family]));
	// The components listed on their own (helper parts appear on their primitive's page).
	const listed = model.components.filter((component) => !component.partOf);

	/** Link rewriting for a markdown file at `file` (repo-relative). */
	const linkFor = (file) => (href) => {
		if(/^(https?:|mailto:|#|\/)/.test(href)) {
			return href;
		}
		const [path, hash] = href.split("#");
		const target = posix.normalize(posix.join(dirname(file), path));
		if(docFiles.has(target)) {
			return docFiles.get(target) + (hash ? `#${hash}` : "");
		}
		return `${REPO}/blob/master/${target}${hash ? `#${hash}` : ""}`;
	};
	const absLinks = (source, link) => source.replace(/\]\(([^)\s]+)\)/g, (match, href) => `](${abs(link(href))})`);

	// --- sidebars ------------------------------------------------------------------

	const docsSidebar = (current) => [
		w.sideHeading("Overview"),
		model.docs.map((doc) => w.sideLink({ url: doc.url, title: doc.title }, doc.url === current)),
		w.sideHeading("Components"),
		w.sideLink({ url: "/components/", title: "All Components", count: listed.length }, current === "/components/"),
		listed.map((component) => w.sideLink({ url: component.url, title: component.title, tag: component.reui ? "ReUI" : "" }, component.url === current))
	].flat().join("");

	const patternsSidebar = (current) => [
		w.sideFilter("Filter categories…"),
		w.sideLink({ url: "/patterns/", title: "All Patterns", count: model.examples.length }, current === "/patterns/"),
		w.sideHeading("Categories"),
		model.families.map((family) => w.sideLink({ url: family.url, title: family.title, count: family.examples.length }, family.url === current))
	].flat().join("");

	const blocksSidebar = (current) => [
		w.sideFilter("Filter categories…"),
		w.sideLink({ url: "/blocks/", title: "All Blocks", count: model.blocks.length }, current === "/blocks/"),
		model.blockGroups.map((group) => [w.sideHeading(group.title), group.categories.map((category) => w.sideLink({ url: category.url, title: category.title, count: category.blocks.length }, category.url === current))])
	].flat(3).join("");

	const toolbar = (placeholder) => [
		h("div", { class: "relative flex-1" },
			w.icon("Search", "pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"),
			h("input", { type: "search", placeholder, "aria-label": placeholder, "data-grid-search": "", class: "h-8 w-full max-w-md rounded-md border-0 bg-transparent pr-2 pl-8 text-sm outline-none placeholder:text-muted-foreground" })),
		w.lookSelect("look-toolbar")
	].join("");

	const pages = [];
	const add = (page) => {
		pages.push(Object.assign({ mdUrl: mdUrlOf(page.url) }, page));
	};

	// --- docs pages ------------------------------------------------------------------

	model.docs.forEach((doc, index) => {
		const link = linkFor(doc.file);
		const rendered = markdown(doc.markdown, { link });
		const body = rendered.html.replace(/^<h1[^>]*>[\s\S]*?<\/h1>\n?/, "");
		const mdUrl = mdUrlOf(doc.url);
		const title = doc.title;
		const description = rendered.description;
		const twin = absLinks(doc.markdown.replace(/^---\n[\s\S]*?\n---\n?/, ""), link);
		add({
			url: doc.url,
			title,
			description,
			section: "docs",
			layout: "docs",
			sidebar: docsSidebar(doc.url),
			toc: rendered.headings,
			body: [
				w.breadcrumbs([{ label: "Docs", url: "/docs/" }, { label: title }]),
				pageHeader(rendered.title || title, description, mdUrl),
				h("div", { class: "md-content" }, body),
				w.pager(model.docs[index - 1], model.docs[index + 1] || { url: "/components/", title: "Components" })
			].join(""),
			md: twin.trim() + "\n",
			search: { t: title, s: "Docs", d: description }
		});
	});

	// --- component pages ---------------------------------------------------------------

	model.components.forEach((component, index) => {
		const entry = component.reui ? "@nemanjan00/qrp-shadcdn/reui" : "@nemanjan00/qrp-shadcdn";
		const family = familiesBySlug.get(component.examples.length ? component.examples[0].family : component.slug);
		const top = component.demo
			? { name: component.demo.id, title: `${component.title} demo`, source: component.demo.source, sourceFile: component.demo.file, kind: "demo" }
			: (component.examples[0] ? { name: component.examples[0].name, title: component.examples[0].title, kind: "example", href: component.examples[0].url } : null);
		const examples = component.demo ? component.examples : component.examples.slice(1);
		const pascal = component.exports.filter((name) => /^[A-Z]/.test(name));
		const importLine = pascal.length
			? `import { ${pascal.slice(0, 8).join(", ")}${pascal.length > 8 ? ", …" : ""} } from "${entry}";`
			: `import { ${component.exports.slice(0, 6).join(", ")} } from "${entry}";`;
		const peers = component.reui && /data-grid/.test(component.name) ? " @tanstack/table-core @tanstack/virtual-core"
			: component.reui && /event-calendar|gantt|date-selector/.test(component.name) ? " date-fns @date-fns/tz"
				: component.reui && component.name === "phone-input" ? " libphonenumber-js"
					: component.reui && /code-block/.test(component.name) ? " shiki" : "";
		const page = builder(linkFor(component.files[0]));
		const extra = h("div", { class: "flex flex-wrap items-center gap-2" },
			sourceBadge(component.reui),
			component.examples.length ? h("a", { href: family ? family.url : "/patterns/", class: w.badge("secondary", "font-normal") }, `${plural(component.examples.length, "example")} →`) : "",
			h("span", { class: "flex-1" }),
			w.lookSelect("look-page"));

		page.html([
			w.breadcrumbs([{ label: "Docs", url: "/docs/" }, { label: "Components", url: "/components/" }, { label: component.title }]),
			pageHeader(component.title, component.description, mdUrlOf(component.url), extra)
		].join(""), `# ${component.title}\n\n${component.description}\n\nSource: ${component.reui ? "ReUI primitive, ported to qrp" : "shadcn/ui component, ported to qrp"}. Import from \`${entry}\`.`);
		if(top) {
			page.html(w.preview(Object.assign({ height: EXAMPLE_HEIGHT, install: component.name }, top, { install: top.kind === "demo" ? component.name : top.name })));
		}
		page.markdown([
			"## Installation",
			"",
			"Install the source into your project with the shadcn CLI (see [Registry](/docs/registry/)):",
			""
		].join("\n"));
		page.html(w.installBlock(component.name), `\`\`\`bash\nnpx shadcn@latest add @qrp/${component.name}\n\`\`\``);
		page.markdown([
			"",
			"Or import it from npm:",
			"",
			"```bash",
			`npm i @nemanjan00/qrp @nemanjan00/qrp-shadcdn${peers}`,
			"```",
			"",
			"## Usage",
			"",
			"```js",
			importLine,
			"```",
			"",
			component.about
		].join("\n"));
		if(examples.length) {
			page.markdown("## Examples");
			examples.forEach((example) => {
				page.markdown(`### ${example.label}`);
				page.html(w.preview({ name: example.name, title: example.title, height: EXAMPLE_HEIGHT, href: example.url }),
					`${example.title} Install: \`npx shadcn@latest add @qrp/${example.name}\`. Source: ${abs(mdUrlOf(example.url))}`);
			});
		}
		if(component.api.markdown) {
			page.markdown(`## API Reference\n\n${component.api.markdown}`);
			if(component.api.dts) {
				page.markdown("### Type declarations");
				page.html(codeBlock(component.api.dts, "ts", component.reui ? `reui/${component.slug}.d.ts` : "index.d.ts"), `\`\`\`ts\n${component.api.dts}\n\`\`\``);
			}
		}
		if(component.parts) {
			page.markdown(`## Related\n\n${component.parts.map((name) => `- [${componentsByName.get(name).title}](${componentsByName.get(name).url}) (\`@qrp/${name}\`): ${componentsByName.get(name).description}`).join("\n")}`);
		}
		if(component.partOf) {
			page.markdown(`Part of [${componentsByName.get(component.partOf).title}](${componentsByName.get(component.partOf).url}).`);
		}
		page.markdown(component.reui
			? `## Credits\n\nPorted from ReUI's ${component.title} ([reui.io](https://reui.io/docs/components/radix/${component.slug}), MIT, Keenthemes). The API follows qrp's conventions; see [Get Started](/docs/get-started/).`
			: `## Credits\n\nPorted from shadcn/ui's ${component.title} ([ui.shadcn.com](https://ui.shadcn.com/docs/components/${component.slug}), MIT).`);
		const done = page.done();
		add({
			url: component.url,
			title: component.title,
			description: component.description,
			section: "components",
			layout: "docs",
			sidebar: docsSidebar(component.url),
			toc: done.headings,
			body: done.html + w.pager(model.components[index - 1], model.components[index + 1]),
			md: absLinks(done.md, (href) => href),
			search: { t: component.title, s: component.reui ? "ReUI primitives" : "Components", d: component.description, k: component.exports.slice(0, 12).join(" ") }
		});
	});

	// --- components index ------------------------------------------------------------

	const componentCard = (component) => {
		const thumb = component.demo ? component.demo.id : (component.examples[0] || {}).name;
		return h("a", { href: component.url, class: "card-link", "data-card": "", "data-keywords": `${component.title} ${component.description}`.toLowerCase() },
			thumb ? w.thumbnail(thumb) : h("div", { class: "flex h-[176px] items-center justify-center bg-muted/40 font-mono text-xs text-muted-foreground" }, esc(component.name)),
			h("div", { class: "flex flex-1 flex-col gap-1 border-t p-3" },
				h("div", { class: "flex items-center justify-between gap-2" },
					h("span", { class: "font-medium" }, esc(component.title)),
					h("span", { class: "text-xs text-muted-foreground" }, component.examples.length ? plural(component.examples.length, "example") : "")),
				h("p", { class: "line-clamp-2 text-xs text-muted-foreground" }, esc(component.description))));
	};
	const stock = listed.filter((component) => !component.reui);
	const reui = listed.filter((component) => component.reui);
	add({
		url: "/components/",
		title: "Components",
		description: `${listed.length} components: the shadcn/ui set and ${reui.length} ReUI primitives, each with its API, live examples and install command.`,
		section: "components",
		layout: "catalog",
		sidebar: docsSidebar("/components/"),
		toolbar: toolbar("Search components…"),
		body: [
			w.breadcrumbs([{ label: "Components" }]),
			pageHeader("Components", `${listed.length} components: the shadcn/ui set and ${reui.length} ReUI primitives, each with its API, live examples and install command. Import them from npm, or install their source with the shadcn CLI.`, "/components.md"),
			h("h2", { class: "mb-3 mt-8 text-lg font-semibold", id: "shadcn" }, `shadcn/ui components (${stock.length})`),
			h("div", { class: "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", "data-card-grid": "" }, stock.map(componentCard)),
			h("h2", { class: "mb-3 mt-10 text-lg font-semibold", id: "reui" }, `ReUI primitives (${reui.length})`),
			h("p", { class: "mb-4 text-sm text-muted-foreground" }, "Import these from ", h("code", { class: "font-mono text-xs" }, "@nemanjan00/qrp-shadcdn/reui"), "."),
			h("div", { class: "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", "data-card-grid": "" }, reui.map(componentCard))
		].join(""),
		md: [
			"# Components",
			"",
			`${listed.length} components. Each page has the API, live examples and the install command.`,
			"",
			`## shadcn/ui components (${stock.length})`,
			"",
			"Import from `@nemanjan00/qrp-shadcdn`.",
			"",
			...stock.map((component) => `- [${component.title}](${abs(component.url)}): ${component.description} Install: \`@qrp/${component.name}\``),
			"",
			`## ReUI primitives (${reui.length})`,
			"",
			"Import from `@nemanjan00/qrp-shadcdn/reui`.",
			"",
			...reui.map((component) => `- [${component.title}](${abs(component.url)}): ${component.description} Install: \`@qrp/${component.name}\``)
		].join("\n") + "\n",
		search: { t: "Components", s: "Pages", d: "Every component" }
	});

	// --- patterns -------------------------------------------------------------------------

	const exampleCard = (example) => h("div", { class: "flex flex-col overflow-hidden rounded-xl border bg-card", "data-card": "", "data-keywords": `${example.name} ${example.title} ${example.label}`.toLowerCase(), id: example.name },
		h("div", { class: "relative border-b bg-background" },
			h("iframe", { "data-src": `/preview/?name=${example.name}&h=${CARD_HEIGHT}`, "data-fixed": "", loading: "lazy", title: example.title, class: "block w-full", style: `height:${CARD_HEIGHT}px` })),
		h("div", { class: "flex items-center gap-2 p-2" },
			h("a", { href: example.url, class: "min-w-0 flex-1 truncate px-1 text-xs text-muted-foreground hover:text-foreground", title: example.title }, esc(example.title)),
			w.registryChip(example.name),
			h("button", { type: "button", class: w.button("outline", "sm", "h-7 text-xs"), "data-view-code": example.name, "data-view-title": example.title }, "View code")));

	model.families.forEach((family, index) => {
		const mdUrl = mdUrlOf(family.url);
		const description = `${plural(family.examples.length, "example")} of ${family.title}${family.description ? `: ${family.description.replace(/\.$/, "").replace(/^\w/, (char) => char.toLowerCase())}` : ""}. Each one is a file you can copy or install.`;
		const extra = family.component ? h("div", { class: "flex items-center gap-2" },
			h("a", { href: family.component.url, class: w.button("outline", "sm", "h-7 gap-1.5 text-xs") }, w.icon("BookOpen", "size-3.5"), `${family.component.title} docs`),
			sourceBadge(family.component.reui)) : "";
		add({
			url: family.url,
			title: `${family.title} Patterns`,
			description,
			section: "patterns",
			layout: "catalog",
			sidebar: patternsSidebar(family.url),
			toolbar: toolbar(`Search ${family.title.toLowerCase()} patterns…`),
			body: [
				w.breadcrumbs([{ label: "Patterns", url: "/patterns/" }, { label: family.title }]),
				pageHeader(family.title, description, mdUrl, extra),
				h("div", { class: "grid grid-cols-1 gap-5 xl:grid-cols-2", "data-card-grid": "" }, family.examples.map(exampleCard)),
				w.pager(model.families[index - 1], model.families[index + 1])
			].join(""),
			md: [
				`# ${family.title} patterns`,
				"",
				description,
				family.component ? `\nComponent docs: ${abs(family.component.url)}` : "",
				"",
				"Install any of them with `npx shadcn@latest add @qrp/<name>`.",
				"",
				...family.examples.map((example) => `- [${example.label}](${abs(example.url)}) \`${example.name}\`: ${example.title}`)
			].join("\n") + "\n",
			search: { t: `${family.title} patterns`, s: "Patterns", d: `${family.examples.length} examples` }
		});

		family.examples.forEach((example, position) => {
			const page = builder((href) => href);
			page.html([
				w.breadcrumbs([{ label: "Patterns", url: "/patterns/" }, { label: family.title, url: family.url }, { label: example.label }]),
				pageHeader(example.label, example.title, mdUrlOf(example.url), h("div", { class: "flex flex-wrap items-center gap-2" },
					family.component ? h("a", { href: family.component.url, class: w.button("outline", "sm", "h-7 gap-1.5 text-xs") }, w.icon("BookOpen", "size-3.5"), `${family.component.title} docs`) : "",
					h("span", { class: w.badge("outline", "font-mono font-normal") }, esc(example.name))))
			].join(""), `# ${example.label}\n\n${example.title}\n\nPattern \`${example.name}\` from the ${family.title} family${family.component ? ` (component docs: ${abs(family.component.url)})` : ""}.`);
			page.html(w.preview({ name: example.name, title: example.title, height: 420 }));
			page.markdown("## Installation");
			page.html(w.installBlock(example.name), `\`\`\`bash\nnpx shadcn@latest add @qrp/${example.name}\n\`\`\`\n\nThe file lands in \`components/examples/${example.name}.js\`.`);
			page.markdown("## Source");
			page.html(h("p", { class: "text-sm text-muted-foreground" }, "Open the ", h("strong", null, "Code"), " tab above for the source in the selected look. In new-york it is:"),
				`\`\`\`js title="components/examples/${example.name}.js"\n${example.source.trim()}\n\`\`\``);
			page.html(h("details", { class: "group mt-3 rounded-lg border" },
				h("summary", { class: "cursor-pointer list-none px-4 py-2.5 text-sm font-medium" }, "Show source"),
				codeBlock(example.source.trim(), "js", `components/examples/${example.name}.js`)));
			const done = page.done();
			add({
				url: example.url,
				title: `${example.label} - ${family.title}`,
				description: example.title,
				section: "patterns",
				layout: "catalog",
				sidebar: patternsSidebar(family.url),
				toolbar: toolbar("Search patterns…"),
				toc: done.headings,
				body: done.html + w.pager(family.examples[position - 1] ? { url: family.examples[position - 1].url, title: family.examples[position - 1].label } : null,
					family.examples[position + 1] ? { url: family.examples[position + 1].url, title: family.examples[position + 1].label } : null),
				md: done.md,
				search: { t: `${family.title}: ${example.label}`, s: "Patterns", d: example.title, k: example.name }
			});
		});
	});

	const familyCard = (family) => h("a", { href: family.url, class: "card-link", "data-card": "", "data-keywords": `${family.title} ${family.description}`.toLowerCase() },
		w.thumbnail(family.examples[0].name),
		h("div", { class: "card-foot" },
			h("span", { class: "font-medium" }, esc(family.title)),
			h("span", { class: "text-xs text-muted-foreground" }, plural(family.examples.length, "pattern"))));
	add({
		url: "/patterns/",
		title: "Patterns",
		description: `${model.examples.length} ready-made examples across ${model.families.length} categories, ported from ReUI. Copy one, or install it with the shadcn CLI.`,
		section: "patterns",
		layout: "catalog",
		sidebar: patternsSidebar("/patterns/"),
		toolbar: toolbar("Search categories…"),
		body: [
			w.breadcrumbs([{ label: "Patterns" }]),
			pageHeader("Patterns", `${model.examples.length} ready-made examples across ${model.families.length} categories, ported from ReUI's free examples: alerts, data grids, filters, event calendars, Gantt charts, file uploads, forms, navigation and more. Copy one, or install it with the shadcn CLI.`, "/patterns.md",
				h("div", { class: "flex flex-wrap gap-2" }, FEATURED.filter((slug) => familiesBySlug.has(slug)).map((slug) => h("a", { href: familiesBySlug.get(slug).url, class: "rounded-full border px-3 py-1 text-sm transition-colors hover:bg-accent" }, esc(familiesBySlug.get(slug).title))))),
			h("div", { class: "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", "data-card-grid": "" }, model.families.map(familyCard))
		].join(""),
		md: [
			"# Patterns",
			"",
			`${model.examples.length} examples in ${model.families.length} categories, ported from ReUI (MIT, Keenthemes). Install one with \`npx shadcn@latest add @qrp/<name>\`.`,
			"",
			...model.families.map((family) => `- [${family.title}](${abs(family.url)}): ${plural(family.examples.length, "example")}. ${family.description}`)
		].join("\n") + "\n",
		search: { t: "Patterns", s: "Pages", d: "Every pattern category" }
	});

	// --- blocks ---------------------------------------------------------------------------

	const blockCredit = (block) => (block.source === "shadcn"
		? `Ported from shadcn/ui's ${block.name} block (${block.license}).`
		: "An original qrp-shadcdn block (MIT).");

	const blockSection = (block) => h("section", { id: block.name, class: "scroll-mt-28 space-y-2", "data-card": "", "data-keywords": `${block.name} ${block.title} ${block.description} ${block.categories.join(" ")}`.toLowerCase() },
		h("div", { class: "flex flex-wrap items-baseline justify-between gap-2" },
			h("h2", { class: "text-lg font-semibold tracking-tight" }, h("a", { href: block.url, class: "hover:underline" }, esc(block.title))),
			h("span", { class: "font-mono text-xs text-muted-foreground" }, esc(block.name))),
		block.description ? h("p", { class: "text-sm text-muted-foreground" }, esc(block.description)) : "",
		w.preview({ name: block.name, title: block.title, kind: "block", height: blockHeight(block.category), viewports: true, href: block.url }));

	model.blockGroups.forEach((group) => group.categories.forEach((category, index) => {
		const description = `${plural(category.blocks.length, "block")} in ${group.title} / ${category.title}. Copy one into your app or install it with the shadcn CLI.`;
		add({
			url: category.url,
			title: `${category.title} Blocks`,
			description,
			section: "blocks",
			layout: "catalog",
			sidebar: blocksSidebar(category.url),
			toolbar: toolbar("Search blocks…"),
			body: [
				w.breadcrumbs([{ label: "Blocks", url: "/blocks/" }, { label: group.title, url: `/blocks/#${group.slug}` }, { label: category.title }]),
				pageHeader(category.title, description, mdUrlOf(category.url)),
				h("div", { class: "space-y-12", "data-card-grid": "" }, category.blocks.map(blockSection)),
				w.pager(group.categories[index - 1], group.categories[index + 1])
			].join(""),
			md: [
				`# ${category.title} blocks`,
				"",
				description,
				"",
				...category.blocks.map((block) => `- [${block.title}](${abs(block.url)}) \`${block.name}\`: ${block.description}`)
			].join("\n") + "\n",
			search: { t: `${category.title} blocks`, s: "Blocks", d: `${group.title}, ${plural(category.blocks.length, "block")}` }
		});

		category.blocks.forEach((block) => {
			const page = builder((href) => href);
			page.html([
				w.breadcrumbs([{ label: "Blocks", url: "/blocks/" }, { label: group.title, url: `/blocks/#${group.slug}` }, { label: category.title, url: category.url }, { label: block.name }]),
				pageHeader(block.title, block.description, mdUrlOf(block.url), h("div", { class: "flex flex-wrap items-center gap-2" },
					h("span", { class: w.badge("outline", "font-mono font-normal") }, esc(block.name)),
					block.categories.slice(1).map((name) => h("span", { class: w.badge("secondary", "font-normal") }, esc(name)))))
			].join(""), `# ${block.title}\n\n${block.description}\n\nBlock \`${block.name}\`, ${group.title} / ${category.title}.`);
			page.html(w.preview({ name: block.name, title: block.title, kind: "block", height: blockHeight(block.category), viewports: true }));
			page.markdown("## Installation");
			page.html(w.installBlock(block.name), `\`\`\`bash\nnpx shadcn@latest add @qrp/${block.name}\n\`\`\``);
			page.markdown([
				"",
				"Every block `export default`s a function that returns a DOM node:",
				"",
				"```js",
				"import { mount } from \"@nemanjan00/qrp\";",
				`import Block from "./${block.files.find((file) => file.source === block.entry).target}";`,
				"",
				"mount(document.getElementById(\"app\"), () => Block());",
				"```",
				"",
				"## Files",
				"",
				...block.files.map((file) => `- \`${file.target}\``),
				"",
				"## Credits",
				"",
				blockCredit(block) + (block.upstream ? ` Upstream: ${block.upstream}` : "")
			].join("\n"));
			const done = page.done();
			add({
				url: block.url,
				title: block.title,
				description: block.description,
				section: "blocks",
				layout: "catalog",
				sidebar: blocksSidebar(category.url),
				toolbar: toolbar("Search blocks…"),
				toc: done.headings,
				body: done.html,
				md: done.md,
				search: { t: block.title, s: "Blocks", d: `${category.title}: ${block.name}`, k: block.name }
			});
		});
	}));

	const categoryCard = (category) => h("a", { href: category.url, class: "card-link", "data-card": "", "data-keywords": `${category.title} ${category.groupTitle}`.toLowerCase() },
		w.thumbnail(category.blocks[0].name),
		h("div", { class: "card-foot" },
			h("span", { class: "font-medium" }, esc(category.title)),
			h("span", { class: "text-xs text-muted-foreground" }, plural(category.blocks.length, "block"))));
	add({
		url: "/blocks/",
		title: "Blocks",
		description: `${model.blocks.length} blocks in ${model.blockGroups.length} groups: page sections built from the components, to copy into your app.`,
		section: "blocks",
		layout: "catalog",
		sidebar: blocksSidebar("/blocks/"),
		toolbar: toolbar("Search block categories…"),
		body: [
			w.breadcrumbs([{ label: "Blocks" }]),
			pageHeader("Blocks", `${model.blocks.length} blocks: qrp-shadcdn's own page sections (AI chat, data grids, pricing, checkout, settings, kanban, Gantt…) and all of shadcn/ui's blocks, ported. Each is source you own.`, "/blocks.md"),
			model.blockGroups.map((group) => [
				h("h2", { id: group.slug, class: "mb-3 mt-8 scroll-mt-28 text-lg font-semibold" }, `${esc(group.title)} (${group.count})`),
				h("div", { class: "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", "data-card-grid": "" }, group.categories.map(categoryCard))
			])
		].flat().join(""),
		md: [
			"# Blocks",
			"",
			`${model.blocks.length} blocks. Install one with \`npx shadcn@latest add @qrp/<name>\`.`,
			"",
			...model.blockGroups.flatMap((group) => [
				`## ${group.title} (${group.count})`,
				"",
				...group.categories.map((category) => `- [${category.title}](${abs(category.url)}): ${category.blocks.map((block) => `\`${block.name}\``).join(", ")}`),
				""
			])
		].join("\n") + "\n",
		search: { t: "Blocks", s: "Pages", d: "Every block category" }
	});

	// --- templates ----------------------------------------------------------------------------

	const templateCard = (template) => h("div", { class: "flex flex-col overflow-hidden rounded-xl border bg-card" },
		h("a", { href: template.url, class: "block aspect-[16/10] overflow-hidden border-b bg-muted" },
			h("img", { src: `/templates/${template.slug}/screenshot.png`, alt: `${template.title} screenshot`, loading: "lazy", class: "size-full object-cover object-top transition-transform duration-300 hover:scale-[1.02]" })),
		h("div", { class: "flex flex-1 flex-col gap-3 p-4" },
			h("div", { class: "space-y-1" },
				h("h2", { class: "font-semibold" }, h("a", { href: template.url, class: "hover:underline" }, esc(template.title))),
				h("p", { class: "text-sm text-muted-foreground" }, esc(template.description))),
			h("div", { class: "flex flex-wrap gap-1.5" }, template.categories.map((name) => h("span", { class: w.badge("secondary", "font-normal") }, esc(name)))),
			h("div", { class: "mt-auto flex flex-wrap gap-2 pt-1" },
				h("a", { href: template.demo, class: w.button("default", "sm") }, w.icon("Eye", "size-4"), "Live demo"),
				h("a", { href: template.url, class: w.button("outline", "sm") }, "Details"),
				h("a", { href: template.download, class: w.button("ghost", "sm"), download: "" }, w.icon("Download", "size-4"), ".zip"))));
	add({
		url: "/templates/",
		title: "Templates",
		description: `${model.templates.length} full-page starters built from the blocks, each a runnable Vite project.`,
		section: "templates",
		layout: "wide",
		body: [
			w.breadcrumbs([{ label: "Templates" }]),
			pageHeader("Templates", `${model.templates.length} full-page starters built from the blocks. Try the live demo, download the Vite project, or install the template into an existing app with the shadcn CLI.`, "/templates.md"),
			h("div", { class: "grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" }, model.templates.map(templateCard))
		].join(""),
		md: [
			"# Templates",
			"",
			"Full-page starters. Each is a Vite project (download) and a registry item (`npx shadcn@latest add @qrp/template-<name>`).",
			"",
			...model.templates.map((template) => `- [${template.title}](${abs(template.url)}): ${template.description} Download: ${abs(template.download)}. Install: \`@qrp/${template.name}\``)
		].join("\n") + "\n",
		search: { t: "Templates", s: "Pages", d: "Full-page starters" }
	});

	model.templates.forEach((template) => {
		const page = builder((href) => href);
		page.html([
			w.breadcrumbs([{ label: "Templates", url: "/templates/" }, { label: template.title }]),
			pageHeader(template.title, template.description, mdUrlOf(template.url), h("div", { class: "flex flex-wrap gap-2" },
				h("a", { href: template.demo, class: w.button("default", "sm") }, w.icon("Eye", "size-4"), "Live demo"),
				h("a", { href: template.download, class: w.button("outline", "sm"), download: "" }, w.icon("Download", "size-4"), "Download .zip"),
				h("a", { href: `${REPO}/tree/master/templates/${template.slug}`, class: w.button("ghost", "sm"), target: "_blank", rel: "noopener" }, w.githubIcon("size-4"), "Source")))
		].join(""), `# ${template.title}\n\n${template.description}\n\nLive demo: ${abs(template.demo)}`);
		page.html(h("div", { class: "my-6 overflow-hidden rounded-xl border bg-muted/30" },
			h("div", { class: "flex h-9 items-center gap-1.5 border-b px-3" },
				["bg-red-400", "bg-yellow-400", "bg-green-400"].map((color) => h("span", { class: `size-2.5 rounded-full ${color}` })),
				h("span", { class: "ml-3 truncate font-mono text-xs text-muted-foreground" }, esc(template.demo)),
				h("span", { class: "flex-1" }),
				h("a", { href: template.demo, target: "_blank", rel: "noopener", class: w.button("ghost", "icon-sm", "size-7"), "aria-label": "Open the demo" }, w.icon("Maximize2", "size-3.5"))),
			h("iframe", { src: template.demo, loading: "lazy", title: `${template.title} live demo`, class: "block h-[720px] w-full bg-background" })));
		page.markdown("## Install");
		page.markdown("Download the Vite project and run it:");
		page.html(codeBlock(`unzip ${template.slug}.zip && cd ${template.slug}\nnpm install\nnpm run dev`, "bash"), `\`\`\`bash\ncurl -LO ${abs(template.download)}\nunzip ${template.slug}.zip && cd ${template.slug}\nnpm install\nnpm run dev\n\`\`\``);
		page.markdown("Or add it to an existing app with the shadcn CLI. It lands in `templates/" + template.slug + "/main.js`, with its blocks:");
		page.html(w.installBlock(template.name), `\`\`\`bash\nnpx shadcn@latest add @qrp/${template.name}\n\`\`\``);
		page.markdown(["## Blocks", "", "The blocks this template is made of:", "", ...template.blocks.map((name) => (blocksByName.has(name) ? `- [${blocksByName.get(name).title}](${blocksByName.get(name).url}) \`${name}\`` : `- \`${name}\``))].join("\n"));
		page.markdown("## main.js");
		page.html(codeBlock(template.main.trim(), "js", `templates/${template.slug}/src/main.js`), `\`\`\`js\n${template.main.trim()}\n\`\`\``);
		const done = page.done();
		add({
			url: template.url,
			title: `${template.title} Template`,
			description: template.description,
			section: "templates",
			layout: "docs",
			toc: done.headings,
			body: done.html,
			md: absLinks(done.md, (href) => href),
			search: { t: `${template.title} template`, s: "Templates", d: template.description }
		});
	});

	// --- not found --------------------------------------------------------------------------

	add({
		url: "/404/",
		title: "Not found",
		description: "This page does not exist.",
		section: "",
		layout: "wide",
		body: h("div", { class: "mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center" },
			h("h1", { class: "text-3xl font-semibold" }, "Not found"),
			h("p", { class: "text-muted-foreground" }, "This page does not exist. Try the search, or start from the docs."),
			h("a", { href: "/docs/", class: w.button() }, "Go to the docs")),
		md: "",
		noIndex: true
	});

	return pages.map((page) => (page.md === undefined ? page : Object.assign(page, { md: page.md && page.md.replace(/\]\((\/[^)\s]*)\)/g, (match, href) => `](${abs(href)})`) })));
};

export default { build, mdUrlOf };
