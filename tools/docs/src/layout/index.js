// The page shell every docs page shares: head (title, description, the
// markdown twin, theme before first paint), the header with the main nav,
// search, GitHub and the theme toggle, the sidebar / content / table of
// contents columns, and the footer with the credits.
import { esc, h } from "../html/index.js";
import { icon, sprite, githubIcon, button } from "../widgets/index.js";

export const SITE_NAME = "qrp-shadcdn";
export const REPO = "https://github.com/nemanjan00/qrp-shadcdn";
const NPM = "https://www.npmjs.com/package/@nemanjan00/qrp-shadcdn";
const QRP = "https://github.com/nemanjan00/qrp";
export const NAV = [
	{ id: "components", label: "Components", url: "/components/" },
	{ id: "patterns", label: "Patterns", url: "/patterns/" },
	{ id: "blocks", label: "Blocks", url: "/blocks/" },
	{ id: "templates", label: "Templates", url: "/templates/" },
	{ id: "docs", label: "Docs", url: "/docs/" }
];
// Runs before first paint: the saved (or system) theme, so nothing flashes.
const THEME_SCRIPT = "try{var t=localStorage.getItem(\"qrp-docs-theme\");if(t===\"dark\"||(!t&&matchMedia(\"(prefers-color-scheme: dark)\").matches))document.documentElement.classList.add(\"dark\")}catch(e){}";
const FAVICON = "data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%228%22 fill=%22%230a0d12%22/%3E%3Cpath d=%22M12 9a7 7 0 0 1 0 14%22 fill=%22none%22 stroke=%22%23ffb23e%22 stroke-width=%223%22 stroke-linecap=%22round%22/%3E%3Ccircle cx=%2211%22 cy=%2216%22 r=%222.5%22 fill=%22%23ffb23e%22/%3E%3C/svg%3E";

const navLink = (entry, active, extra = "") => h("a", {
	href: entry.url,
	class: `rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground ${active ? "font-medium text-foreground" : "text-muted-foreground"} ${extra}`,
	"aria-current": active ? "page" : null
}, esc(entry.label));

const header = (page) => h("header", { class: "sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80" },
	h("div", { class: "mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 lg:px-6" },
		h("button", { type: "button", class: button("ghost", "icon-sm", "lg:hidden"), "data-mobile-toggle": "", "aria-label": "Menu", "aria-expanded": "false" }, icon("Menu", "size-5")),
		h("a", { href: "/", class: "mr-4 flex items-center gap-2 font-semibold", "aria-label": `${SITE_NAME} home` },
			h("img", { src: "/qrp-logo.svg", alt: "", width: "52", height: "16", class: "h-5 w-auto" }),
			h("span", { class: "text-sm tracking-tight" }, SITE_NAME)),
		h("nav", { class: "hidden items-center gap-0.5 lg:flex", "aria-label": "Main" }, NAV.map((entry) => navLink(entry, entry.id === page.section))),
		h("div", { class: "ml-auto flex items-center gap-1" },
			h("button", {
				type: "button",
				"data-search-open": "",
				class: "inline-flex h-8 items-center gap-2 rounded-md border bg-muted/40 px-2.5 text-sm text-muted-foreground shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground sm:w-60 lg:w-64",
				"aria-label": "Search"
			}, icon("Search", "size-4"), h("span", { class: "hidden flex-1 text-left sm:inline" }, "Search…"),
			h("kbd", { class: "pointer-events-none hidden h-5 items-center gap-0.5 rounded border bg-background px-1.5 font-mono text-[10px] font-medium sm:inline-flex" }, "⌘K")),
			h("a", { href: REPO, target: "_blank", rel: "noopener", class: button("ghost", "icon-sm"), "aria-label": "GitHub", title: "GitHub" }, githubIcon("size-4")),
			h("button", { type: "button", class: button("ghost", "icon-sm"), "data-theme-toggle": "", "aria-label": "Toggle theme", title: "Toggle theme" },
				icon("Sun", "size-4 dark:hidden"), icon("Moon", "hidden size-4 dark:block")))),
	h("div", { class: "hidden max-h-[calc(100svh-3.5rem)] overflow-y-auto border-t bg-background px-4 pb-6 lg:hidden", "data-mobile-nav": "" },
		h("nav", { class: "flex flex-col gap-0.5 py-3", "aria-label": "Main (mobile)" }, NAV.map((entry) => navLink(entry, entry.id === page.section, "block"))),
		page.sidebar ? h("div", { class: "border-t pt-2", "data-mobile-sidebar": "" }) : ""));

const footer = () => h("footer", { class: "border-t" },
	h("div", { class: "mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-8 text-sm text-muted-foreground lg:flex-row lg:items-start lg:justify-between lg:px-6" },
		h("div", { class: "max-w-2xl space-y-2" },
			h("p", null, "Components and examples ported from ",
				h("a", { href: "https://reui.io", class: "font-medium text-foreground underline underline-offset-4", target: "_blank", rel: "noopener" }, "ReUI"),
				" by Keenthemes (MIT). Stock components and blocks from ",
				h("a", { href: "https://ui.shadcn.com", class: "font-medium text-foreground underline underline-offset-4", target: "_blank", rel: "noopener" }, "shadcn/ui"),
				" (MIT). qrp-shadcdn is an independent project, not affiliated with or endorsed by either. ",
				h("a", { href: "/docs/credits/", class: "underline underline-offset-4" }, "Credits"), "."),
			h("p", null, "Built with ", h("a", { href: QRP, class: "font-medium text-foreground underline underline-offset-4", target: "_blank", rel: "noopener" }, "qrp"), ". MIT licensed.")),
		h("div", { class: "flex flex-wrap items-center gap-x-4 gap-y-1" },
			h("a", { href: "/docs/", class: "hover:text-foreground" }, "Docs"),
			h("a", { href: "/llms.txt", class: "hover:text-foreground" }, "llms.txt"),
			h("a", { href: "/registry.json", class: "hover:text-foreground" }, "Registry"),
			h("a", { href: NPM, class: "hover:text-foreground", target: "_blank", rel: "noopener" }, "npm"),
			h("a", { href: REPO, class: "hover:text-foreground", target: "_blank", rel: "noopener" }, "GitHub"))));

const toc = (headings) => {
	const shown = headings.filter((heading) => heading.level === 2 || heading.level === 3);
	if(shown.length < 2) {
		return "";
	}
	return h("aside", { class: "sticky top-20 hidden h-fit max-h-[calc(100svh-6rem)] w-56 shrink-0 overflow-y-auto xl:block", "aria-label": "On this page" },
		h("p", { class: "mb-2 text-sm font-medium" }, "On This Page"),
		h("ul", { class: "space-y-1.5 border-l text-sm", "data-toc": "" }, shown.map((heading) => h("li", null,
			h("a", {
				href: `#${heading.id}`,
				class: `-ml-px block border-l border-transparent text-muted-foreground transition-colors hover:text-foreground data-[active=true]:border-foreground data-[active=true]:text-foreground ${heading.level === 3 ? "pl-6" : "pl-3"}`
			}, esc(heading.text))))));
};

const sidebarColumn = (sidebar) => (sidebar ? h("aside", {
	class: "sticky top-14 hidden h-[calc(100svh-3.5rem)] w-64 shrink-0 overflow-y-auto border-r px-3 py-5 lg:block",
	"aria-label": "Section"
}, sidebar) : "");

const bodyOf = (page) => {
	if(page.layout === "docs") {
		return h("div", { class: "mx-auto flex max-w-[1440px]" },
			sidebarColumn(page.sidebar),
			h("main", { id: "main", class: "min-w-0 flex-1 px-4 py-8 lg:px-10" },
				h("div", { class: "mx-auto flex max-w-[1080px] gap-12" },
					h("article", { class: "min-w-0 max-w-3xl flex-1" }, page.body),
					toc(page.toc || []))));
	}
	if(page.layout === "catalog") {
		return h("div", { class: "mx-auto flex max-w-[1440px]" },
			sidebarColumn(page.sidebar),
			h("main", { id: "main", class: "min-w-0 flex-1" },
				page.toolbar ? h("div", { class: "sticky top-14 z-30 flex h-12 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur lg:px-6" }, page.toolbar) : "",
				h("div", { class: "px-4 py-6 lg:px-6" }, page.body)));
	}
	return h("main", { id: "main", class: "mx-auto max-w-[1440px] px-4 py-8 lg:px-6" }, page.body);
};

/**
 * The whole HTML document of a page.
 * @param {object} page url, mdUrl, title, description, section, layout, sidebar, toolbar, body, toc
 * @param {object} site homepage (absolute origin)
 * @returns {string}
 */
export const render = (page, site) => {
	const title = page.url === "/docs/" ? `Docs - ${SITE_NAME}` : `${page.title} - ${SITE_NAME}`;
	const canonical = `${site.homepage}${page.url}`;
	// The sprite is drawn last: it holds every icon the parts above used.
	const parts = [header(page), bodyOf(page), footer()];
	return "<!doctype html>\n" + h("html", { lang: "en" },
		h("head", null,
			h("meta", { charset: "utf-8" }),
			h("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
			h("title", null, esc(title)),
			h("meta", { name: "description", content: page.description || "" }),
			h("link", { rel: "canonical", href: canonical }),
			page.mdUrl ? h("link", { rel: "alternate", type: "text/markdown", href: page.mdUrl, title: "Markdown" }) : "",
			h("meta", { property: "og:type", content: "website" }),
			h("meta", { property: "og:site_name", content: SITE_NAME }),
			h("meta", { property: "og:title", content: title }),
			h("meta", { property: "og:description", content: page.description || "" }),
			h("meta", { property: "og:url", content: canonical }),
			h("meta", { name: "twitter:card", content: "summary" }),
			h("link", { rel: "icon", href: FAVICON }),
			h("script", null, THEME_SCRIPT),
			h("link", { rel: "stylesheet", href: site.assets.css }),
			h("link", { rel: "stylesheet", href: site.assets.fonts }),
			h("link", { rel: "modulepreload", href: site.assets.js }),
			h("script", { type: "module", src: site.assets.js })),
		h("body", { class: "min-h-svh bg-background font-sans text-foreground antialiased", "data-section": page.section || "" },
			sprite(),
			h("a", { href: "#main", class: "sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-3 focus:py-2" }, "Skip to content"),
			parts));
};

export default { render, NAV, SITE_NAME, REPO };
