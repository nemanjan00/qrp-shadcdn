/**
 * @block category-card-01
 * @title Category tiles
 * @description A grid of shop categories as tinted tiles with an icon, name and item count, linking to each category.
 * @categories category-card, ecommerce
 */
import { el } from "@nemanjan00/qrp";
import { Armchair, Lamp, Bed, CookingPot, Flower2, Bath } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Armchair, Lamp, Bed, CookingPot, Flower2, Bath });
const CATEGORIES = [
	{ name: "Seating", count: 128, icon: I.Armchair, tint: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
	{ name: "Lighting", count: 86, icon: I.Lamp, tint: "bg-sky-500/10 text-sky-700 dark:text-sky-300" },
	{ name: "Bedroom", count: 64, icon: I.Bed, tint: "bg-violet-500/10 text-violet-700 dark:text-violet-300" },
	{ name: "Kitchen", count: 142, icon: I.CookingPot, tint: "bg-rose-500/10 text-rose-700 dark:text-rose-300" },
	{ name: "Plants", count: 39, icon: I.Flower2, tint: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" },
	{ name: "Bathroom", count: 51, icon: I.Bath, tint: "bg-teal-500/10 text-teal-700 dark:text-teal-300" }
];

export default function CategoryCard01() {
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-12" },
		el("div", { class: "flex items-end justify-between" },
			el("h2", { class: "text-2xl font-semibold tracking-tight" }, "Shop by room"),
			el("a", { href: "#", class: "text-sm font-medium hover:underline" }, "All categories")),
		el("div", { class: "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6" }, CATEGORIES.map((category) => el("a", {
			href: "#",
			class: "group flex flex-col items-center gap-3 rounded-xl border p-6 text-center transition-colors hover:bg-muted/50"
		},
		el("span", { class: `flex size-14 items-center justify-center rounded-full ${category.tint}` }, category.icon({ class: "size-6" })),
		el("span", { class: "font-medium" }, category.name),
		el("span", { class: "text-xs text-muted-foreground" }, `${category.count} items`)))));
}
