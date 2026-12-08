/**
 * @block blog-01
 * @title Article grid with categories
 * @description A blog index: category filter chips above a responsive grid of article cards with cover gradient, tag, title, excerpt and author line.
 * @categories blog, marketing, content
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Card, CardContent, CardFooter, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const POSTS = [
	{ id: 1, tag: "Engineering", title: "Why we render real DOM nodes", excerpt: "A virtual DOM solves a problem we don't have. Here's what we do instead.", author: "Mira Kovač", initials: "MK", date: "Jan 12", hue: "from-sky-500/30 to-indigo-500/30" },
	{ id: 2, tag: "Design", title: "Designing with tokens, not colors", excerpt: "One set of variables, two themes, zero forks of the component library.", author: "Tomás Reyes", initials: "TR", date: "Jan 8", hue: "from-amber-500/30 to-rose-500/30" },
	{ id: 3, tag: "Product", title: "What we learned from 400 dashboards", excerpt: "The same five widgets show up everywhere. So we made them blocks.", author: "Ada Lind", initials: "AL", date: "Dec 29", hue: "from-emerald-500/30 to-teal-500/30" },
	{ id: 4, tag: "Engineering", title: "Keyed lists without a reconciler", excerpt: "How a 5 KB core moves rows instead of rebuilding them.", author: "Mira Kovač", initials: "MK", date: "Dec 18", hue: "from-violet-500/30 to-fuchsia-500/30" }
];
const TAGS = ["All", "Engineering", "Design", "Product"];

export default function Blog01() {
	const s = state({ tag: "All" });
	const visible = () => POSTS.filter((post) => s.tag === "All" || post.tag === s.tag);
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-16" },
		el("div", { class: "flex flex-col gap-4 md:flex-row md:items-end md:justify-between" },
			el("div", { class: "flex flex-col gap-2" },
				el("h2", { class: "text-3xl font-semibold tracking-tight" }, "From the blog"),
				el("p", { class: "text-muted-foreground" }, "Notes on building interfaces that stay fast.")),
			ToggleGroup({ type: "single", variant: "outline", size: "sm", value: [s, "tag"], class: "flex-wrap" },
				TAGS.map((tag) => ToggleGroupItem({ value: tag }, tag)))),
		el("div", { class: "grid gap-6 sm:grid-cols-2 lg:grid-cols-3" },
			list(visible, (post) => post.id, (post) => Card({ class: "overflow-hidden pt-0" },
				el("div", { class: `aspect-[16/9] bg-gradient-to-br ${post.hue}`, "aria-hidden": "true" }),
				CardContent({ class: "flex flex-col gap-2" },
					Badge({ variant: "secondary", class: "w-fit" }, post.tag),
					el("h3", { class: "text-lg font-semibold leading-snug" }, el("a", { href: "#", class: "hover:underline" }, post.title)),
					el("p", { class: "text-sm text-muted-foreground" }, post.excerpt)),
				CardFooter({ class: "mt-auto gap-2 text-sm text-muted-foreground" },
					Avatar({ size: "sm" }, AvatarFallback(post.initials)), post.author, el("span", { "aria-hidden": "true" }, "·"), post.date)))));
}
