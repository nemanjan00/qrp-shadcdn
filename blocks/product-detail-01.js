/**
 * @block product-detail-01
 * @title Product page with gallery
 * @description A product detail layout: thumbnail gallery that swaps the main image, title, rating, price, size picker, quantity, add-to-bag and an accordion of details.
 * @categories product-detail, ecommerce
 */
import { el, state } from "@nemanjan00/qrp";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger, Button, Label, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
import { ShoppingBag, Truck } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ShoppingBag, Truck });
const IMAGES = [
	{ id: 0, label: "Front", tint: "from-slate-300 to-slate-500" },
	{ id: 1, label: "Back", tint: "from-slate-400 to-slate-600" },
	{ id: 2, label: "Detail", tint: "from-zinc-300 to-stone-500" },
	{ id: 3, label: "On model", tint: "from-neutral-300 to-neutral-500" }
];
const SIZES = ["XS", "S", "M", "L", "XL"];

export default function ProductDetail01() {
	const s = state({ image: 0, size: "M" });
	return el("section", { class: "mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:grid-cols-2" },
		el("div", { class: "flex flex-col gap-3" },
			el("div", { class: () => `aspect-square rounded-xl bg-gradient-to-br ${IMAGES[s.image].tint} dark:opacity-80`, role: "img", "aria-label": () => `Rain shell, ${IMAGES[s.image].label.toLowerCase()} view` }),
			el("div", { class: "grid grid-cols-4 gap-3" }, IMAGES.map((image) => el("button", {
				type: "button",
				"aria-label": `${image.label} view`,
				"aria-pressed": () => String(s.image === image.id),
				class: () => `aspect-square rounded-lg bg-gradient-to-br ${image.tint} ring-offset-2 ring-offset-background dark:opacity-80 ${s.image === image.id ? "ring-2 ring-primary" : ""}`,
				onclick: () => {
					s.image = image.id;
				}
			})))),
		el("div", { class: "flex flex-col gap-6" },
			el("div", { class: "flex flex-col gap-2" },
				el("h1", { class: "text-3xl font-semibold tracking-tight" }, "Packable rain shell"),
				el("div", { class: "flex items-center gap-2 text-sm text-muted-foreground" }, Rating({ value: 4.7, size: "sm" }), "4.7 · 1,204 reviews"),
				el("p", { class: "text-2xl font-semibold" }, "$165")),
			el("p", { class: "text-muted-foreground" }, "Three-layer waterproof fabric that packs into its own pocket. Taped seams, pit zips, and a hood that moves with you."),
			el("div", { class: "flex flex-col gap-3" },
				Label(() => `Size: ${s.size}`),
				ToggleGroup({ type: "single", variant: "outline", value: [s, "size"], class: "flex-wrap", "aria-label": "Size" },
					SIZES.map((size) => ToggleGroupItem({ value: size, class: "w-12" }, size)))),
			Button({ size: "lg" }, I.ShoppingBag(), "Add to bag"),
			el("p", { class: "flex items-center gap-2 text-sm text-muted-foreground" }, I.Truck({ class: "size-4" }), "Free delivery and 60-day returns"),
			Accordion({ type: "multiple", defaultValue: ["materials"] },
				AccordionItem({ value: "materials" }, AccordionTrigger("Materials"), AccordionContent({ class: "text-muted-foreground" }, "Recycled nylon face, PFC-free water repellent, 20k mm waterproof rating.")),
				AccordionItem({ value: "care" }, AccordionTrigger("Care"), AccordionContent({ class: "text-muted-foreground" }, "Machine wash cold, tumble dry low to reactivate the finish.")),
				AccordionItem({ value: "fit" }, AccordionTrigger("Fit"), AccordionContent({ class: "text-muted-foreground" }, "Regular fit with room for a mid layer. Model is 183 cm wearing M.")))));
}
