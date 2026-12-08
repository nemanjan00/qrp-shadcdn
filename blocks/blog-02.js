/**
 * @block blog-02
 * @title Article layout with table of contents
 * @description A long-form post: title block with author and reading time, prose body, and a sticky on-page table of contents on wide screens.
 * @categories blog, content
 */
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Separator } from "@nemanjan00/qrp-shadcdn";

const SECTIONS = [
	{ id: "blog-02-why", title: "Why it matters", body: "Most interface work is wiring: data in, events out. When that wiring is explicit, the code reads like the screen it draws, and the next person can change it without fear." },
	{ id: "blog-02-how", title: "How we approached it", body: "We kept every component a plain function. Props in, a DOM node out. State lives in one reactive object, and anything that reads it updates itself." },
	{ id: "blog-02-results", title: "What changed", body: "Bundles shrank by two thirds. More importantly, new teammates shipped a screen in their first week, because there was nothing to learn but the platform." }
];

export default function Blog02() {
	return el("article", { class: "mx-auto grid w-full max-w-5xl gap-10 px-4 py-16 lg:grid-cols-[1fr_220px]" },
		el("div", { class: "flex min-w-0 flex-col gap-6" },
			el("header", { class: "flex flex-col gap-4" },
				Badge({ variant: "outline", class: "w-fit" }, "Case study"),
				el("h1", { class: "text-3xl font-semibold tracking-tight text-balance md:text-4xl" }, "Rebuilding the billing console in six weeks"),
				el("div", { class: "flex items-center gap-3 text-sm text-muted-foreground" },
					Avatar(AvatarFallback("SO")),
					el("div", { class: "flex flex-col" },
						el("span", { class: "font-medium text-foreground" }, "Sam Okafor"),
						el("span", {}, "Feb 3, 2026 · 6 min read")))),
			Separator(),
			SECTIONS.map((section) => el("section", { class: "flex flex-col gap-3", id: section.id },
				el("h2", { class: "scroll-mt-20 text-xl font-semibold" }, section.title),
				el("p", { class: "leading-7 text-muted-foreground" }, section.body))),
			el("blockquote", { class: "border-l-2 pl-4 italic" }, "“The best refactor is the one nobody notices, except in the load time.”")),
		el("aside", { class: "hidden lg:block" },
			el("nav", { class: "sticky top-20 flex flex-col gap-2 text-sm", "aria-label": "On this page" },
				el("p", { class: "font-medium" }, "On this page"),
				SECTIONS.map((section) => el("a", { href: `#${section.id}`, class: "text-muted-foreground hover:text-foreground" }, section.title)))));
}
