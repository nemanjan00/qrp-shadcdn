/**
 * @block checkout-01
 * @title One-page checkout
 * @description Contact, shipping address and delivery method sections with a radio-card choice, a payment field group and an order total that follows the delivery choice.
 * @categories checkout, ecommerce, form
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Field, FieldGroup, FieldLabel, FieldLegend, FieldSet, Input, Label, RadioGroup, RadioGroupItem, Separator } from "@nemanjan00/qrp-shadcdn";
import { Lock } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Lock });
const SUBTOTAL = 212;
const METHODS = [
	{ id: "standard", label: "Standard", detail: "3–5 business days", price: 0 },
	{ id: "express", label: "Express", detail: "Next business day", price: 15 }
];

export default function Checkout01() {
	const s = state({ method: "standard", save: true });
	const shipping = () => METHODS.find((method) => method.id === s.method).price;
	const field = (id, label, props = {}) => Field(FieldLabel({ for: id }, label), Input({ id, ...props }));
	return el("section", { class: "mx-auto grid w-full max-w-5xl gap-8 px-4 py-12 lg:grid-cols-[1fr_340px]" },
		el("form", { class: "flex flex-col gap-8", onsubmit: (event) => event.preventDefault() },
			FieldSet(FieldLegend("Contact"), FieldGroup(field("checkout-01-email", "Email", { type: "email", autocomplete: "email" }))),
			FieldSet(FieldLegend("Shipping address"), FieldGroup(
				el("div", { class: "grid gap-4 sm:grid-cols-2" }, field("checkout-01-first", "First name"), field("checkout-01-last", "Last name")),
				field("checkout-01-address", "Address", { autocomplete: "street-address" }),
				el("div", { class: "grid gap-4 sm:grid-cols-3" }, field("checkout-01-city", "City"), field("checkout-01-region", "Region"), field("checkout-01-zip", "Postal code")))),
			FieldSet(FieldLegend("Delivery"),
				RadioGroup({ value: [s, "method"], class: "grid gap-3 sm:grid-cols-2" }, METHODS.map((method) => Label({
					for: `checkout-01-${method.id}`,
					class: "flex cursor-pointer items-start gap-3 rounded-lg border p-4 has-[[data-state=checked]]:border-primary"
				},
				RadioGroupItem({ value: method.id, id: `checkout-01-${method.id}` }),
				el("span", { class: "flex flex-1 flex-col gap-1" },
					el("span", { class: "font-medium" }, method.label),
					el("span", { class: "text-sm font-normal text-muted-foreground" }, method.detail)),
				el("span", { class: "text-sm" }, method.price ? `$${method.price}` : "Free"))))),
			FieldSet(FieldLegend("Payment"), FieldGroup(
				field("checkout-01-card", "Card number", { inputmode: "numeric", placeholder: "1234 1234 1234 1234" }),
				el("div", { class: "grid grid-cols-2 gap-4" }, field("checkout-01-exp", "Expiry", { placeholder: "MM / YY" }), field("checkout-01-cvc", "CVC", { inputmode: "numeric" })),
				el("div", { class: "flex items-center gap-2" }, Checkbox({ id: "checkout-01-save", checked: [s, "save"] }), Label({ for: "checkout-01-save", class: "font-normal" }, "Save details for next time"))))),
		Card({ class: "h-fit lg:sticky lg:top-6" },
			CardHeader(CardTitle("Total")),
			CardContent({ class: "flex flex-col gap-3 text-sm" },
				el("div", { class: "flex justify-between" }, el("span", { class: "text-muted-foreground" }, "Subtotal"), el("span", {}, `$${SUBTOTAL}`)),
				el("div", { class: "flex justify-between" }, el("span", { class: "text-muted-foreground" }, "Shipping"), el("span", {}, () => (shipping() ? `$${shipping()}` : "Free"))),
				Separator(),
				el("div", { class: "flex justify-between text-base font-semibold" }, el("span", {}, "Due today"), el("span", { class: "tabular-nums" }, () => `$${SUBTOTAL + shipping()}`)),
				Button({ class: "mt-2 w-full" }, I.Lock(), "Pay now"),
				el("p", { class: "text-center text-xs text-muted-foreground" }, "Payments are encrypted end to end."))));
}
