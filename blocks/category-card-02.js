/**
 * @block category-card-02
 * @title Featured collections
 * @description Large collection cards with a gradient backdrop, overlaid title, short pitch and a shop link; the first spans two columns on desktop.
 * @categories category-card, ecommerce, marketing
 */
import { el } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { ArrowRight } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ArrowRight });
const COLLECTIONS = [
	{ title: "The quiet desk", pitch: "Everything for a calmer workday, under $200.", gradient: "from-stone-300 to-stone-500 dark:from-stone-700 dark:to-stone-900", wide: true },
	{ title: "Outdoor living", pitch: "Weatherproof and easy to store.", gradient: "from-emerald-300 to-teal-500 dark:from-emerald-800 dark:to-teal-950" },
	{ title: "Small spaces", pitch: "Folds, stacks and hides away.", gradient: "from-indigo-300 to-sky-500 dark:from-indigo-800 dark:to-sky-950" }
];

export default function CategoryCard02() {
	return el("section", { class: "mx-auto grid w-full max-w-6xl gap-4 px-4 py-12 md:grid-cols-3" }, COLLECTIONS.map((collection) => el("article", {
		class: `relative flex min-h-64 flex-col justify-end overflow-hidden rounded-xl bg-gradient-to-br p-6 ${collection.gradient} ${collection.wide ? "md:col-span-2" : ""}`
	},
	el("div", { class: "relative flex flex-col gap-2 rounded-lg bg-background/85 p-4 backdrop-blur" },
		el("h3", { class: "text-xl font-semibold" }, collection.title),
		el("p", { class: "text-sm text-muted-foreground" }, collection.pitch),
		Button({ variant: "link", class: "w-fit px-0", as: "a", href: "#" }, "Shop the edit", I.ArrowRight())))));
}
