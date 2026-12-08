/**
 * @block coupon-01
 * @title Promo code field
 * @description An order-total card with a promo code input that validates codes, shows the applied discount as a removable chip and updates the total.
 * @categories coupon, ecommerce, checkout
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardHeader, CardTitle, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Separator } from "@nemanjan00/qrp-shadcdn";
import { Tag, X } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Tag, X });
const SUBTOTAL = 180;
const CODES = { WELCOME10: { label: "10% off", apply: (total) => total * 0.1 }, FREESHIP: { label: "Free shipping", apply: () => 8 } };
const SHIPPING = 8;

export default function Coupon01() {
	const s = state({ input: "", applied: "", error: "" });
	const discount = () => (s.applied ? CODES[s.applied].apply(SUBTOTAL) : 0);
	const apply = () => {
		const code = s.input.trim().toUpperCase();
		if (CODES[code]) {
			s.applied = code;
			s.input = "";
			s.error = "";
		} else {
			s.error = code ? `“${code}” isn't a valid code.` : "Enter a code first.";
		}
	};
	const line = (label, value) => el("div", { class: "flex justify-between text-sm" }, el("span", { class: "text-muted-foreground" }, label), el("span", { class: "tabular-nums" }, value));
	return el("div", { class: "flex justify-center px-4 py-12" },
		Card({ class: "w-full max-w-sm" },
			CardHeader(CardTitle("Order total")),
			CardContent({ class: "flex flex-col gap-3" },
				line("Subtotal", `$${SUBTOTAL.toFixed(2)}`),
				line("Shipping", `$${SHIPPING.toFixed(2)}`),
				when(() => s.applied, (code) => el("div", { class: "flex items-center justify-between text-sm" },
					Badge({ variant: "secondary", class: "gap-1" }, I.Tag({ class: "size-3" }), code,
						el("button", { type: "button", class: "ml-1 rounded-sm opacity-70 hover:opacity-100", "aria-label": `Remove ${code}`, onclick: () => {
							s.applied = "";
						} }, I.X({ class: "size-3" }))),
					el("span", { class: "text-emerald-600 tabular-nums dark:text-emerald-400" }, () => `−$${discount().toFixed(2)}`))),
				Separator(),
				el("div", { class: "flex justify-between font-semibold" }, el("span", {}, "Total"), el("span", { class: "tabular-nums" }, () => `$${(SUBTOTAL + SHIPPING - discount()).toFixed(2)}`)),
				el("form", { class: "flex flex-col gap-1 pt-2", onsubmit: (event) => {
					event.preventDefault();
					apply();
				} },
				InputGroup(
					InputGroupAddon(I.Tag()),
					InputGroupInput({ placeholder: "Promo code (try WELCOME10)", "aria-label": "Promo code", bind: [s, "input"], "aria-invalid": () => Boolean(s.error) }),
					InputGroupAddon({ align: "inline-end" }, InputGroupButton({ type: "submit", variant: "secondary" }, "Apply"))),
				el("p", { class: "min-h-4 text-xs text-destructive", "aria-live": "polite" }, () => s.error)))));
}
