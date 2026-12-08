// The static building blocks of the docs pages, as HTML strings: icons,
// buttons, the look switcher, install commands, preview frames and cards.
// Interactive parts carry data-* hooks that tools/docs/client/docs wires up.
import * as lucide from "lucide";
import { buttonVariants } from "../../../../components/button.js";
import { badgeVariants } from "../../../../components/badge.js";
import { cn } from "../../../../utils/index.js";
import { esc, h } from "../html/index.js";

export const LOOKS = [
	{ value: "new-york", label: "New York" },
	{ value: "vega", label: "Vega" },
	{ value: "nova", label: "Nova" },
	{ value: "maia", label: "Maia" },
	{ value: "lyra", label: "Lyra" },
	{ value: "mira", label: "Mira" },
	{ value: "luma", label: "Luma" },
	{ value: "sera", label: "Sera" },
	{ value: "rhea", label: "Rhea" }
];
export const REGISTRY = "@qrp";
export const PACKAGE_MANAGERS = [
	{ id: "pnpm", run: (args) => `pnpm dlx ${args}` },
	{ id: "npm", run: (args) => `npx ${args}` },
	{ id: "yarn", run: (args) => `yarn dlx ${args}` },
	{ id: "bun", run: (args) => `bunx --bun ${args}` }
];
const DEFAULT_PM = "npm";
const GITHUB_PATH = "M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3";

// --- icons ---------------------------------------------------------------------

// Every icon a page uses is drawn once, in a sprite at the top of <body>
// (sprite()), and referenced with <use>: a sidebar or a page of previews
// repeats the same few icons hundreds of times.
const used = new Set();

/**
 * A lucide icon, referenced from the page's sprite.
 * @param {string} name lucide export name, e.g. "Search"
 * @param {string} [classes]
 */
export const icon = (name, classes = "size-4") => {
	if(!lucide[name]) {
		throw new Error(`no lucide icon ${name}`);
	}
	used.add(name);
	return `<svg class="i ${classes}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
};

/** The sprite with every icon used so far; the layout puts it in each page. */
export const sprite = () => h("svg", { xmlns: "http://www.w3.org/2000/svg", style: "display:none", "aria-hidden": "true" },
	Array.from(used).sort().map((name) => h("symbol", { id: `i-${name}`, viewBox: "0 0 24 24" }, lucide[name].map(([tag, attributes]) => h(tag, attributes)))));

export const githubIcon = (classes = "size-4") => h("svg", { viewBox: "0 0 24 24", fill: "currentColor", "aria-hidden": "true", class: classes }, h("path", { d: GITHUB_PATH }));

// --- controls --------------------------------------------------------------------

/** shadcn's button classes, for links and buttons alike. */
export const button = (variant = "default", size = "default", extra = "") => cn(buttonVariants({ variant, size }), extra);
export const badge = (variant = "secondary", extra = "") => cn(badgeVariants({ variant }), extra);

const SELECT = "h-8 w-fit min-w-0 appearance-none rounded-md border border-input bg-transparent py-1 pr-8 pl-2.5 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50";

/** The look switcher: a native select the client keeps in sync on every page. */
export const lookSelect = (id = "look") => h("div", { class: "relative inline-flex items-center" },
	h("label", { for: id, class: "sr-only" }, "Look"),
	h("select", { id, class: SELECT, "data-look-select": "", title: "Look: how every component on the page is styled" },
		LOOKS.map((look) => h("option", { value: look.value }, esc(look.label)))),
	icon("ChevronDown", "pointer-events-none absolute right-2.5 size-4 text-muted-foreground opacity-60"));

/** A button that copies `text` (data-copy-text) and flips to a check. */
export const copyButton = (text, label = "Copy", extra = "") => h("button", {
	type: "button",
	class: `btn-icon ${extra}`.trim(),
	"data-copy-text": text,
	"aria-label": label,
	title: label
}, icon("Copy", "size-3.5"));

/** The `@qrp/<name>` chip ReUI's cards show, copying the name. */
export const registryChip = (name) => h("button", {
	type: "button",
	class: "chip",
	"data-copy-text": `${REGISTRY}/${name}`,
	title: `Copy ${REGISTRY}/${name}`
}, h("span", { class: "truncate" }, esc(`${REGISTRY}/${name}`)), icon("Copy", "size-3 shrink-0"));

// --- install commands --------------------------------------------------------------

/** The CLI command for each package manager. */
export const installCommands = (names) => {
	const args = `shadcn@latest add ${[].concat(names).map((name) => `${REGISTRY}/${name}`).join(" ")}`;
	return PACKAGE_MANAGERS.map((pm) => ({ id: pm.id, command: pm.run(args) }));
};

/** The install command with pnpm/npm/yarn/bun tabs, like ReUI's docs. */
export const installBlock = (names) => {
	const commands = installCommands(names);
	const current = commands.find((one) => one.id === DEFAULT_PM);
	const data = commands.reduce((all, one) => Object.assign(all, { [`data-cmd-${one.id}`]: one.command }), {});
	return h("div", { class: "install-block overflow-hidden rounded-lg border bg-muted/40", "data-pm": "" },
		h("div", { class: "flex h-10 items-center gap-1 border-b px-2" },
			icon("Terminal", "ml-1 mr-1 size-3.5 text-muted-foreground"),
			commands.map((one) => h("button", {
				type: "button",
				class: "pm-tab",
				"data-pm-tab": one.id,
				"aria-selected": one.id === DEFAULT_PM ? "true" : "false"
			}, one.id)),
			h("span", { class: "flex-1" }),
			h("button", { type: "button", class: "btn-icon", "data-pm-copy": "", "aria-label": "Copy command", title: "Copy command" }, icon("Copy", "size-3.5"))),
		h("pre", { class: "overflow-x-auto px-4 py-3 font-mono text-[13px]" }, h("code", Object.assign({ "data-pm-command": "" }, data), esc(current.command))));
};

// --- previews ----------------------------------------------------------------------

/**
 * A preview frame with Preview / Code tabs. The client sets the iframe's src
 * (with the look and theme) and loads the code from the registry on demand.
 * @param {object} options
 * @param {string} options.name registry item (or demo id)
 * @param {string} [options.title]
 * @param {number} [options.height] minimum height in px
 * @param {string} [options.kind] example | block | demo
 * @param {string} [options.source] inline source (demos; no registry item)
 * @param {string} [options.install] registry item to install (demos: the component)
 * @param {boolean} [options.viewports] desktop/tablet/mobile toggles (blocks)
 * @param {string} [options.href] page of the item, linked from the toolbar
 */
export const preview = (options) => {
	const height = options.height || 360;
	const install = options.install || options.name;
	const src = `/preview/?name=${encodeURIComponent(options.name)}&h=${height}`;
	return h("div", {
		class: "pv",
		"data-preview": "",
		"data-name": options.name,
		"data-kind": options.kind || "example",
		"data-code-item": options.source ? null : install
	},
	h("div", { class: "pv-bar" },
		h("div", { class: "pv-tabs", role: "tablist" },
			["Preview", "Code"].map((label, index) => h("button", {
				type: "button",
				role: "tab",
				class: "pv-tab",
				"data-tab": label.toLowerCase(),
				"aria-selected": index === 0 ? "true" : "false"
			}, icon(index === 0 ? "Eye" : "Code", "size-3.5"), label))),
		options.title ? h("span", { class: "hidden min-w-0 truncate text-xs text-muted-foreground md:block" }, esc(options.title)) : "",
		h("span", { class: "flex-1" }),
		options.viewports ? h("div", { class: "vp", role: "group", "aria-label": "Viewport" },
			[["Monitor", "100%", "Desktop"], ["Tablet", "768px", "Tablet"], ["Smartphone", "390px", "Mobile"]].map(([name, width, label], index) => h("button", {
				type: "button",
				class: "vp-btn",
				"data-viewport": width,
				"aria-pressed": index === 0 ? "true" : "false",
				"aria-label": label,
				title: label
			}, icon(name, "size-3.5")))) : "",
		registryChip(install),
		options.href ? h("a", { href: options.href, class: "btn-icon", title: "Open page", "aria-label": "Open page" }, icon("FileText", "size-3.5")) : "",
		h("a", { href: src, target: "_blank", rel: "noopener", class: "btn-icon", title: "Open in a new tab", "aria-label": "Open in a new tab", "data-open-preview": "" }, icon("Maximize2", "size-3.5"))),
	h("div", { "data-pane": "preview", class: "pv-stage" },
		h("div", { class: "pv-box", "data-viewport-box": "" },
			h("iframe", {
				"data-src": src,
				"data-min": String(height),
				loading: "lazy",
				title: options.title || options.name,
				class: "pv-frame",
				style: `height:${height}px`
			}))),
	h("div", { "data-pane": "code", hidden: true, class: "code-pane" },
		options.source
			? h("script", { type: "text/plain", "data-inline-source": "", "data-file": options.sourceFile || `${options.name}.js` }, options.source.replace(/<\/script/gi, "<\\/script"))
			: "",
		h("div", { "data-code-target": "" })));
};

/** A scaled-down live preview for cards (pointer events off, lazy). */
export const thumbnail = (name, height = 176) => h("div", { class: "thumb", style: `height:${height}px`, "aria-hidden": "true" },
	h("iframe", {
		"data-src": `/preview/?name=${encodeURIComponent(name)}&h=${height * 2}`,
		"data-thumb": "",
		loading: "lazy",
		tabindex: "-1",
		title: "",
		class: "thumb-frame",
		style: `height:${height * 2}px`
	}));

// --- page furniture ----------------------------------------------------------------

/** Breadcrumbs: [{ label, url? }]. */
export const breadcrumbs = (trail) => h("nav", { "aria-label": "Breadcrumb", class: "mb-3 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground" },
	trail.map((step, index) => [
		index ? icon("ChevronRight", "size-3.5") : "",
		step.url && index < trail.length - 1
			? h("a", { href: step.url, class: "transition-colors hover:text-foreground" }, esc(step.label))
			: h("span", { class: index === trail.length - 1 ? "text-foreground" : "" }, esc(step.label))
	]));

/** "Copy Markdown" + a link to the page's .md twin. */
export const markdownActions = (mdUrl) => h("div", { class: "flex shrink-0 items-center gap-1" },
	h("button", { type: "button", class: button("secondary", "sm", "h-7 gap-1.5 text-xs"), "data-copy-markdown": mdUrl }, icon("Copy", "size-3.5"), "Copy Markdown"),
	h("a", { href: mdUrl, class: button("ghost", "sm", "h-7 gap-1.5 text-xs text-muted-foreground") }, icon("FileText", "size-3.5"), "Markdown"));

/** Previous / next links at the bottom of a page. */
export const pager = (previous, next) => h("div", { class: "mt-12 flex items-center justify-between gap-4 border-t pt-6" },
	previous ? h("a", { href: previous.url, class: button("outline", "sm", "gap-1.5") }, icon("ArrowLeft", "size-3.5"), esc(previous.title)) : h("span"),
	next ? h("a", { href: next.url, class: button("outline", "sm", "gap-1.5") }, esc(next.title), icon("ArrowRight", "size-3.5")) : h("span"));

/** A sidebar link with an optional count. */
export const sideLink = (link, active) => h("a", {
	href: link.url,
	class: "side-link",
	"aria-current": active ? "page" : null,
	"data-filter-item": link.title.toLowerCase()
}, h("span", { class: "truncate" }, esc(link.title), link.tag ? h("span", { class: "side-tag" }, esc(link.tag)) : ""),
link.count !== undefined ? h("span", { class: "side-count" }, String(link.count)) : "");

/** A heading for a sidebar group. */
export const sideHeading = (text) => h("div", { class: "side-heading" }, esc(text));

/** The sidebar filter input. */
export const sideFilter = (placeholder) => h("div", { class: "relative mb-2 px-1" },
	icon("Search", "pointer-events-none absolute top-1/2 left-3.5 size-3.5 -translate-y-1/2 text-muted-foreground"),
	h("input", { type: "search", placeholder, "aria-label": placeholder, "data-filter": "", class: "h-8 w-full rounded-md border border-input bg-transparent pr-2 pl-8 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30" }));

export default {
	LOOKS, icon, sprite, githubIcon, button, badge, lookSelect, copyButton, registryChip, installCommands, installBlock,
	preview, thumbnail, breadcrumbs, markdownActions, pager, sideLink, sideHeading, sideFilter
};
