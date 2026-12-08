/**
 * @block product-card-01
 * @title Product card with variants
 * @description A product card with image area, sale badge, rating, color swatches that change the label, price with strike-through and add-to-cart feedback.
 * @categories product-card, ecommerce
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardFooter } from "@nemanjan00/qrp-shadcdn";
import { Rating } from "@nemanjan00/qrp-shadcdn/reui/rating";
import { ShoppingBag, Check, Heart } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ShoppingBag, Check, Heart });
const COLORS = [
	{ id: "sand", label: "Sand", swatch: "bg-amber-200", tint: "from-amber-100 to-amber-300 dark:from-amber-900 dark:to-amber-700" },
	{ id: "slate", label: "Slate", swatch: "bg-slate-500", tint: "from-slate-200 to-slate-400 dark:from-slate-800 dark:to-slate-600" },
	{ id: "moss", label: "Moss", swatch: "bg-emerald-700", tint: "from-emerald-100 to-emerald-300 dark:from-emerald-950 dark:to-emerald-800" }
];

export default function ProductCard01() {
	const s = state({ color: "sand", added: false, liked: false });
	const current = () => COLORS.find((color) => color.id === s.color);
	return el("div", { class: "flex justify-center px-4 py-12" },
		Card({ class: "w-full max-w-xs overflow-hidden pt-0" },
			el("div", { class: () => `relative aspect-square bg-gradient-to-br ${current().tint}` },
				Badge({ class: "absolute top-3 left-3" }, "−20%"),
				Button({ variant: "secondary", size: "icon", class: "absolute top-3 right-3 rounded-full", "aria-label": "Save to wishlist", "aria-pressed": () => String(s.liked), onclick: () => {
					s.liked = !s.liked;
				} }, I.Heart({ class: () => (s.liked ? "fill-current" : "") }))),
			CardContent({ class: "flex flex-col gap-2" },
				el("div", { class: "flex items-center gap-2 text-sm text-muted-foreground" }, Rating({ value: 4.5, size: "sm" }), "(212)"),
				el("h3", { class: "font-semibold" }, "Field Tote, 18 L"),
				el("p", { class: "text-sm text-muted-foreground" }, () => `Colour: ${current().label}`),
				el("div", { class: "flex gap-2", role: "radiogroup", "aria-label": "Colour" }, COLORS.map((color) => el("button", {
					type: "button",
					role: "radio",
					"aria-checked": () => String(s.color === color.id),
					"aria-label": color.label,
					class: () => `size-6 rounded-full border-2 ${color.swatch} ${s.color === color.id ? "border-foreground" : "border-transparent"}`,
					onclick: () => {
						s.color = color.id;
					}
				}))),
				el("div", { class: "flex items-baseline gap-2" },
					el("span", { class: "text-xl font-semibold" }, "$96"),
					el("span", { class: "text-sm text-muted-foreground line-through" }, "$120"))),
			CardFooter(Button({ class: "w-full", onclick: () => {
				s.added = true;
			} }, () => (s.added ? I.Check() : I.ShoppingBag()), () => (s.added ? "Added to cart" : "Add to cart")))));
}
