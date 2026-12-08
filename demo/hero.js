// The demo page's frame: header, the landing (demo/landing — what
// qrp-shadcdn holds, built from its own components), the component index and
// the footer.

import { el, Button, switchTheme } from "@nemanjan00/qrp-shadcdn";

export { hero } from "./landing/index.js";

const QRP_SITE = "https://qrp.nemanja.top/";
const QRP_REPO = "https://github.com/nemanjan00/qrp";
const REPO = "https://github.com/nemanjan00/qrp-shadcdn";
// The docs site's sections (tools/docs, built next to this page by build:site).
const SECTIONS = [
	["/docs/", "Docs"],
	["/components/", "Components"],
	["/patterns/", "Patterns"],
	["/blocks/", "Blocks"],
	["/templates/", "Templates"]
];

const external = (href, label, props = {}) => el("a", Object.assign({ href, target: "_blank", rel: "noopener" }, props), label);

/** The sticky top bar. */
export const header = (theme, anchors) => el("header", { class: "sticky top-0 z-40 border-b bg-background/95 backdrop-blur" },
	el("div", { class: "mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4" },
		el("a", { href: "#top", class: "flex items-center gap-2 font-semibold" },
			el("img", { src: "./qrp-logo.svg", alt: "", width: "52", height: "16", class: "h-5 w-auto" }),
			el("span", {}, "shadcdn")),
		el("nav", { class: "flex items-center gap-1 text-sm", "aria-label": "Site" },
			...SECTIONS.map(([href, label]) => el("a", { href, class: "hidden rounded-md px-2 py-1 text-muted-foreground hover:text-foreground md:block" }, label)),
			el("a", { href: anchors.components, class: "rounded-md px-2 py-1 text-muted-foreground hover:text-foreground md:hidden" }, "Components"),
			external(QRP_SITE, "qrp", { class: "hidden rounded-md px-2 py-1 text-muted-foreground hover:text-foreground lg:block" }),
			external(REPO, "GitHub", { class: "rounded-md px-2 py-1 text-muted-foreground hover:text-foreground" }),
			Button({ variant: "ghost", size: "sm", onclick: (event) => switchTheme(() => { theme.dark = !theme.dark; }, { origin: event.currentTarget }) }, () => (theme.dark ? "Light" : "Dark"))
		)
	)
);

/** A chip index of every demo section. */
export const componentIndex = (demos, slug) => el("nav", { id: "components", class: "scroll-mt-20 space-y-4", "aria-labelledby": "components-title" },
	el("h2", { id: "components-title", class: "text-2xl font-semibold tracking-tight" }, `Components (${demos.length})`),
	el("ul", { class: "flex flex-wrap gap-2" },
		...demos.map((entry) => el("li", {},
			el("a", { href: `#${slug(entry.name)}`, class: "inline-flex rounded-full border px-3 py-1 text-sm hover:bg-accent" }, entry.name))))
);

/** Page footer. */
export const footer = () => el("footer", { class: "border-t" },
	el("div", { class: "mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row" },
		el("p", { class: "text-center sm:text-left" }, "MIT licensed. Components ported from ", external("https://ui.shadcn.com", "shadcn/ui", { class: "underline underline-offset-4" }), "; components and patterns ported from ", external("https://reui.io", "ReUI", { class: "underline underline-offset-4" }), " by Keenthemes (MIT); icons from ", external("https://lucide.dev", "lucide", { class: "underline underline-offset-4" }), ". ", el("a", { href: "/docs/credits/", class: "underline underline-offset-4" }, "Credits"), "."),
		el("p", {}, "Built with ", external(QRP_REPO, "qrp", { class: "font-medium text-foreground underline underline-offset-4" }), ".")
	)
);
