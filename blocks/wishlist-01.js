/**
 * @block wishlist-01
 * @title Wishlist grid
 * @description Saved products with remove and move-to-cart actions, a price-drop badge and an empty state once everything is gone.
 * @categories wishlist, ecommerce
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardFooter, Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@nemanjan00/qrp-shadcdn";
import { Heart, X } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Heart, X });

export default function Wishlist01() {
	const s = state({
		items: [
			{ id: "w1", name: "Wool overshirt", price: 120, was: 150, tint: "from-stone-300 to-stone-500" },
			{ id: "w2", name: "Leather card holder", price: 45, tint: "from-amber-300 to-orange-600" },
			{ id: "w3", name: "Linen bedding set", price: 210, tint: "from-sky-200 to-slate-400" }
		],
		moved: 0
	});
	const drop = (id) => {
		s.items = s.items.filter((item) => item.id !== id);
	};
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-12" },
		el("div", { class: "flex items-center justify-between" },
			el("h2", { class: "text-2xl font-semibold tracking-tight" }, "Saved for later"),
			el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (s.moved ? `${s.moved} moved to cart` : `${s.items.length} items`))),
		when(() => s.items.length > 0,
			() => el("div", { class: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" },
				list(() => s.items, (item) => item.id, (item) => Card({ class: "overflow-hidden pt-0" },
					el("div", { class: `relative aspect-[4/3] bg-gradient-to-br ${item.tint} dark:opacity-80` },
						item.was ? Badge({ class: "absolute top-3 left-3" }, "Price drop") : null,
						Button({ variant: "secondary", size: "icon-sm", class: "absolute top-3 right-3 rounded-full", "aria-label": `Remove ${item.name}`, onclick: () => drop(item.id) }, I.X())),
					CardContent({ class: "flex items-baseline justify-between gap-2" },
						el("h3", { class: "font-medium" }, item.name),
						el("span", { class: "flex items-baseline gap-1 tabular-nums" },
							item.was ? el("span", { class: "text-xs text-muted-foreground line-through" }, `$${item.was}`) : null,
							`$${item.price}`)),
					CardFooter(Button({ class: "w-full", variant: "outline", onclick: () => {
						s.moved += 1;
						drop(item.id);
					} }, "Move to cart"))))),
			() => Empty({ class: "border" },
				EmptyHeader(EmptyMedia({ variant: "icon" }, I.Heart()), EmptyTitle("Nothing saved yet"), EmptyDescription("Tap the heart on any product to keep it here.")))));
}
