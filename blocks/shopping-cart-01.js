/**
 * @block shopping-cart-01
 * @title Cart page with order summary
 * @description Cart line items with quantity steppers and remove buttons beside a sticky order summary that recomputes subtotal, shipping and tax.
 * @categories shopping-cart, ecommerce
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Button, ButtonGroup, Card, CardContent, CardFooter, CardHeader, CardTitle, Empty, EmptyDescription, EmptyHeader, EmptyTitle, Separator } from "@nemanjan00/qrp-shadcdn";
import { Minus, Plus, Trash2 } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Minus, Plus, Trash2 });
const FREE_SHIPPING_FROM = 150;
const SHIPPING = 9;
const TAX_RATE = 0.08;
const money = (value) => `$${value.toFixed(2)}`;

export default function ShoppingCart01() {
	const s = state({ items: [
		{ id: "t1", name: "Merino crew sweater", variant: "Charcoal · M", price: 88, qty: 1, tint: "from-zinc-300 to-zinc-500" },
		{ id: "t2", name: "Canvas field jacket", variant: "Olive · L", price: 140, qty: 1, tint: "from-lime-300 to-emerald-600" },
		{ id: "t3", name: "Wool socks, 3 pack", variant: "Mixed", price: 24, qty: 2, tint: "from-orange-200 to-red-400" }
	] });
	const subtotal = () => s.items.reduce((sum, item) => sum + item.price * item.qty, 0);
	const shipping = () => (subtotal() >= FREE_SHIPPING_FROM || subtotal() === 0 ? 0 : SHIPPING);
	const tax = () => subtotal() * TAX_RATE;
	const change = (id, delta) => {
		s.items = s.items.map((item) => (item.id === id ? { ...item, qty: Math.max(1, item.qty + delta) } : item));
	};
	const remove = (id) => {
		s.items = s.items.filter((item) => item.id !== id);
	};
	const row = (label, value) => el("div", { class: "flex justify-between text-sm" }, el("span", { class: "text-muted-foreground" }, label), el("span", { class: "tabular-nums" }, value));
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-8 px-4 py-12 lg:grid-cols-[1fr_320px]" },
		el("div", { class: "flex flex-col gap-4" },
			el("h1", { class: "text-2xl font-semibold tracking-tight" }, () => `Your cart (${s.items.length})`),
			when(() => s.items.length > 0,
				() => el("ul", { class: "flex flex-col divide-y rounded-lg border" },
					list(() => s.items, (item) => item.id, (item) => el("li", { class: "flex gap-4 p-4" },
						el("div", { class: `size-20 shrink-0 rounded-md bg-gradient-to-br ${item.tint} dark:opacity-80`, "aria-hidden": "true" }),
						el("div", { class: "flex min-w-0 flex-1 flex-col gap-1" },
							el("span", { class: "font-medium" }, item.name),
							el("span", { class: "text-sm text-muted-foreground" }, item.variant),
							el("div", { class: "mt-auto flex flex-wrap items-center gap-2" },
								ButtonGroup({ "aria-label": `${item.name} quantity` },
									Button({ variant: "outline", size: "icon-sm", "aria-label": "Fewer", onclick: () => change(item.id, -1) }, I.Minus()),
									Button({ variant: "outline", size: "sm", class: "pointer-events-none w-9 tabular-nums", tabindex: "-1" }, () => String(item.qty)),
									Button({ variant: "outline", size: "icon-sm", "aria-label": "More", onclick: () => change(item.id, 1) }, I.Plus())),
								Button({ variant: "ghost", size: "sm", class: "text-muted-foreground", onclick: () => remove(item.id) }, I.Trash2(), "Remove"))),
						el("span", { class: "font-medium tabular-nums" }, () => money(item.price * item.qty))))),
				() => Empty({ class: "border" }, EmptyHeader(EmptyTitle("Your cart is empty"), EmptyDescription("Items you add will show up here."))))),
		Card({ class: "h-fit lg:sticky lg:top-6" },
			CardHeader(CardTitle("Order summary")),
			CardContent({ class: "flex flex-col gap-3" },
				row("Subtotal", () => money(subtotal())),
				row("Shipping", () => (shipping() === 0 ? "Free" : money(shipping()))),
				row("Estimated tax", () => money(tax())),
				Separator(),
				el("div", { class: "flex justify-between font-semibold" }, el("span", {}, "Total"), el("span", { class: "tabular-nums" }, () => money(subtotal() + shipping() + tax()))),
				el("p", { class: "text-xs text-muted-foreground" }, () => (subtotal() >= FREE_SHIPPING_FROM ? "You qualify for free shipping." : `Add ${money(FREE_SHIPPING_FROM - subtotal())} for free shipping.`))),
			CardFooter(Button({ class: "w-full", disabled: () => s.items.length === 0 }, "Checkout"))));
}
