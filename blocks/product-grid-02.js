/**
 * @block product-grid-02
 * @title Paginated catalogue
 * @description A dense catalogue grid with quick-add buttons and numbered pagination that pages through the items.
 * @categories product-grid, ecommerce
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Button, Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@nemanjan00/qrp-shadcdn";
import { Plus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Plus });
const PAGE_SIZE = 8;
const HUES = ["from-rose-200 to-rose-400", "from-amber-200 to-amber-400", "from-lime-200 to-lime-400", "from-sky-200 to-sky-400", "from-violet-200 to-violet-400"];
const ITEMS = Array.from({ length: 20 }, (_, index) => ({ id: index + 1, name: `Print no. ${index + 1}`, price: 18 + (index * 7) % 40, hue: HUES[index % HUES.length] }));
const PAGES = Math.ceil(ITEMS.length / PAGE_SIZE);

export default function ProductGrid02() {
	const s = state({ page: 1, cart: 0 });
	const pageItems = () => ITEMS.slice((s.page - 1) * PAGE_SIZE, s.page * PAGE_SIZE);
	const go = (page) => (event) => {
		event.preventDefault();
		s.page = Math.min(PAGES, Math.max(1, page));
	};
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12" },
		el("div", { class: "flex items-center justify-between" },
			el("h2", { class: "text-2xl font-semibold tracking-tight" }, "Art prints"),
			el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => `${s.cart} in cart`)),
		el("div", { class: "grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" },
			list(pageItems, (item) => item.id, (item) => el("div", { class: "group flex flex-col gap-2" },
				el("div", { class: `relative aspect-[3/4] rounded-lg bg-gradient-to-br ${item.hue} dark:opacity-80` },
					Button({ size: "icon-sm", variant: "secondary", class: "absolute right-2 bottom-2", "aria-label": `Add ${item.name}`, onclick: () => {
						s.cart += 1;
					} }, I.Plus())),
				el("div", { class: "flex justify-between text-sm" },
					el("span", { class: "font-medium" }, item.name),
					el("span", { class: "text-muted-foreground tabular-nums" }, `$${item.price}`))))),
		Pagination(PaginationContent(
			PaginationItem(PaginationPrevious({ href: "#", onclick: (event) => go(s.page - 1)(event) })),
			Array.from({ length: PAGES }, (_, index) => PaginationItem(PaginationLink({ href: "#", isActive: () => s.page === index + 1, onclick: go(index + 1) }, String(index + 1)))),
			PaginationItem(PaginationNext({ href: "#", onclick: (event) => go(s.page + 1)(event) })))));
}
