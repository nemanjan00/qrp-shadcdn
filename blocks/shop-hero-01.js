/**
 * @block shop-hero-01
 * @title Seasonal shop hero
 * @description A storefront hero with a seasonal headline, two shopping actions and three highlighted product tiles with prices.
 * @categories shop-hero, ecommerce, hero
 */
import { el } from "@nemanjan00/qrp";
import { Badge, Button } from "@nemanjan00/qrp-shadcdn";

const HIGHLIGHTS = [
	{ name: "Alpine fleece", price: "$89", tint: "from-orange-200 to-rose-400 dark:from-orange-900 dark:to-rose-800" },
	{ name: "Trail boots", price: "$160", tint: "from-stone-300 to-amber-600 dark:from-stone-800 dark:to-amber-900" },
	{ name: "Down vest", price: "$120", tint: "from-sky-200 to-indigo-400 dark:from-sky-900 dark:to-indigo-800" }
];

export default function ShopHero01() {
	return el("section", { class: "mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2" },
		el("div", { class: "flex flex-col gap-6" },
			Badge({ variant: "outline", class: "w-fit" }, "Winter collection"),
			el("h1", { class: "text-4xl font-semibold tracking-tight text-balance md:text-5xl" }, "Gear for the cold, made to last a decade"),
			el("p", { class: "text-lg text-muted-foreground" }, "Repair-friendly layers in recycled fibres, with free repairs for the first five years."),
			el("div", { class: "flex flex-wrap gap-3" }, Button({ size: "lg" }, "Shop women"), Button({ size: "lg", variant: "outline" }, "Shop men"))),
		el("div", { class: "grid grid-cols-2 gap-4 sm:grid-cols-3" }, HIGHLIGHTS.map((item, index) => el("a", {
			href: "#",
			class: `group flex flex-col gap-2 ${index === 0 ? "col-span-2 sm:col-span-1" : ""}`
		},
		el("div", { class: `aspect-[3/4] rounded-xl bg-gradient-to-br ${item.tint} transition-transform group-hover:-translate-y-1` }),
		el("div", { class: "flex justify-between text-sm" }, el("span", { class: "font-medium" }, item.name), el("span", { class: "text-muted-foreground" }, item.price))))));
}
