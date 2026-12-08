/**
 * @block product-card-02
 * @title Horizontal product row
 * @description A compact horizontal product listing for search results: thumbnail, title, specs, stock state, price and a quantity stepper.
 * @categories product-card, ecommerce, list
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button, ButtonGroup, Card } from "@nemanjan00/qrp-shadcdn";
import { Minus, Plus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Minus, Plus });
const PRODUCTS = [
	{ id: "a", name: "Ceramic pour-over set", spec: "Stoneware · 600 ml", price: 48, stock: 12, tint: "from-orange-200 to-rose-300 dark:from-orange-900 dark:to-rose-800" },
	{ id: "b", name: "Hand grinder, steel burr", spec: "40 g hopper · 5 settings", price: 89, stock: 3, tint: "from-zinc-200 to-zinc-400 dark:from-zinc-800 dark:to-zinc-600" },
	{ id: "c", name: "Gooseneck kettle", spec: "1 L · temperature hold", price: 74, stock: 0, tint: "from-sky-200 to-indigo-300 dark:from-sky-900 dark:to-indigo-800" }
];

export default function ProductCard02() {
	const s = state({ qty: { a: 1, b: 1, c: 0 } });
	const step = (id, delta, max) => {
		s.qty[id] = Math.min(max, Math.max(0, s.qty[id] + delta));
	};
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-12" }, PRODUCTS.map((product) => Card({ class: "flex-row items-center gap-4 p-4" },
		el("div", { class: `size-20 shrink-0 rounded-md bg-gradient-to-br ${product.tint}`, "aria-hidden": "true" }),
		el("div", { class: "flex min-w-0 flex-1 flex-col gap-1" },
			el("h3", { class: "truncate font-medium" }, product.name),
			el("p", { class: "text-sm text-muted-foreground" }, product.spec),
			product.stock === 0
				? Badge({ variant: "outline", class: "w-fit" }, "Out of stock")
				: Badge({ variant: "secondary", class: "w-fit" }, product.stock < 5 ? `Only ${product.stock} left` : "In stock")),
		el("div", { class: "flex flex-col items-end gap-2" },
			el("span", { class: "font-semibold tabular-nums" }, `$${product.price}`),
			ButtonGroup({ "aria-label": `${product.name} quantity` },
				Button({ variant: "outline", size: "icon-sm", "aria-label": "Fewer", disabled: () => s.qty[product.id] === 0, onclick: () => step(product.id, -1, product.stock) }, I.Minus()),
				Button({ variant: "outline", size: "sm", class: "pointer-events-none w-9 tabular-nums", tabindex: "-1" }, () => String(s.qty[product.id])),
				Button({ variant: "outline", size: "icon-sm", "aria-label": "More", disabled: () => s.qty[product.id] >= product.stock, onclick: () => step(product.id, 1, product.stock) }, I.Plus()))))));
}
