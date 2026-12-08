/**
 * @block product-grid-01
 * @title Sortable product grid
 * @description A product grid with a result count, a sort select and a price filter; cards re-order and filter live.
 * @categories product-grid, ecommerce
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Card, CardContent, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Slider } from "@nemanjan00/qrp-shadcdn";

const PRODUCTS = [
	{ id: 1, name: "Linen throw", price: 64, added: 3, tint: "from-stone-200 to-stone-400 dark:from-stone-800 dark:to-stone-600" },
	{ id: 2, name: "Oak side table", price: 189, added: 1, tint: "from-amber-200 to-orange-400 dark:from-amber-900 dark:to-orange-700" },
	{ id: 3, name: "Glass carafe", price: 32, added: 6, tint: "from-sky-100 to-cyan-300 dark:from-sky-900 dark:to-cyan-700" },
	{ id: 4, name: "Wool rug, 2×3 m", price: 420, added: 2, tint: "from-rose-200 to-red-400 dark:from-rose-900 dark:to-red-700" },
	{ id: 5, name: "Stoneware bowl set", price: 58, added: 5, tint: "from-lime-100 to-emerald-300 dark:from-lime-900 dark:to-emerald-700" },
	{ id: 6, name: "Reading lamp", price: 129, added: 4, tint: "from-violet-200 to-fuchsia-300 dark:from-violet-900 dark:to-fuchsia-700" }
];
const SORTS = {
	newest: (a, b) => b.added - a.added,
	"price-asc": (a, b) => a.price - b.price,
	"price-desc": (a, b) => b.price - a.price
};

export default function ProductGrid01() {
	const s = state({ sort: "newest", max: 450 });
	const visible = () => PRODUCTS.filter((product) => product.price <= s.max).slice().sort(SORTS[s.sort]);
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12" },
		el("div", { class: "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between" },
			el("div", { class: "flex flex-col gap-1" },
				el("h2", { class: "text-2xl font-semibold tracking-tight" }, "Living room"),
				el("p", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => `${visible().length} products`)),
			el("div", { class: "flex flex-col gap-4 sm:flex-row sm:items-end" },
				el("div", { class: "flex w-full flex-col gap-2 sm:w-48" },
					Label(() => `Up to $${s.max}`),
					Slider({ value: [s, "max"], min: 30, max: 450, step: 10, "aria-label": "Maximum price" })),
				Select({ value: [s, "sort"] },
					SelectTrigger({ class: "w-full sm:w-44", "aria-label": "Sort by" }, SelectValue()),
					SelectContent(
						SelectItem({ value: "newest" }, "Newest"),
						SelectItem({ value: "price-asc" }, "Price: low to high"),
						SelectItem({ value: "price-desc" }, "Price: high to low"))))),
		el("div", { class: "grid grid-cols-2 gap-4 md:grid-cols-3" },
			list(visible, (product) => product.id, (product) => Card({ class: "overflow-hidden pt-0" },
				el("div", { class: `aspect-[4/3] bg-gradient-to-br ${product.tint}`, "aria-hidden": "true" }),
				CardContent({ class: "flex flex-col gap-1" },
					el("h3", { class: "text-sm font-medium" }, product.name),
					el("span", { class: "text-sm text-muted-foreground tabular-nums" }, `$${product.price}`))))));
}
