/**
 * @block shopping-cart-02
 * @title Slide-over mini cart
 * @description A header cart button with a count badge that opens a side sheet listing items, a free-shipping progress bar and checkout actions.
 * @categories shopping-cart, ecommerce, sheet
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Button, Progress, Separator, Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@nemanjan00/qrp-shadcdn";
import { ShoppingCart, X } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ShoppingCart, X });
const FREE_SHIPPING_FROM = 100;

export default function ShoppingCart02() {
	const s = state({ items: [
		{ id: "m1", name: "Trail runner socks", price: 18, qty: 2 },
		{ id: "m2", name: "Insulated bottle", price: 34, qty: 1 }
	] });
	const count = () => s.items.reduce((sum, item) => sum + item.qty, 0);
	const subtotal = () => s.items.reduce((sum, item) => sum + item.price * item.qty, 0);
	return el("div", { class: "flex justify-end border-b px-4 py-3" },
		Sheet(
			SheetTrigger(Button({ variant: "outline", class: "relative" }, I.ShoppingCart(), "Cart",
				Badge({ class: "ml-1 h-5 min-w-5 rounded-full px-1 tabular-nums" }, () => String(count())))),
			SheetContent({ side: "right", class: "flex w-full flex-col sm:max-w-sm" },
				SheetHeader(SheetTitle("Your cart"), SheetDescription(() => `${count()} items`)),
				el("div", { class: "flex flex-col gap-2 px-4" },
					el("p", { class: "text-sm" }, () => (subtotal() >= FREE_SHIPPING_FROM ? "Free shipping unlocked" : `$${FREE_SHIPPING_FROM - subtotal()} away from free shipping`)),
					Progress({ value: () => Math.min(100, (subtotal() / FREE_SHIPPING_FROM) * 100), "aria-label": "Free shipping progress" })),
				el("ul", { class: "flex flex-1 flex-col gap-3 overflow-y-auto px-4" },
					list(() => s.items, (item) => item.id, (item) => el("li", { class: "flex items-center gap-3" },
						el("div", { class: "size-12 shrink-0 rounded-md bg-muted" }),
						el("div", { class: "flex min-w-0 flex-1 flex-col" },
							el("span", { class: "truncate text-sm font-medium" }, item.name),
							el("span", { class: "text-xs text-muted-foreground" }, `${item.qty} × $${item.price}`)),
						Button({ variant: "ghost", size: "icon-sm", "aria-label": `Remove ${item.name}`, onclick: () => {
							s.items = s.items.filter((entry) => entry.id !== item.id);
						} }, I.X())))),
				Separator(),
				SheetFooter(
					el("div", { class: "flex justify-between font-medium" }, el("span", {}, "Subtotal"), el("span", { class: "tabular-nums" }, () => `$${subtotal()}`)),
					Button("Checkout"),
					Button({ variant: "outline" }, "View cart")))));
}
