/**
 * @block solution-inventory-02
 * @title Stock adjustment form
 * @description Record a stock movement: product lookup, movement type (receive, ship, adjust), quantity stepper, reason and a preview of the resulting level.
 * @categories solution-inventory, inventory, form
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Field, FieldGroup, FieldLabel, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const PRODUCTS = { "BX-100": { name: "Shipping box S", stock: 40 }, "TP-220": { name: "Packing tape", stock: 12 }, "LB-310": { name: "Thermal labels", stock: 900 } };
const SIGN = { receive: 1, ship: -1, adjust: 1 };

export default function SolutionInventory02() {
	const s = state({ sku: "BX-100", type: "receive", qty: 50, reason: "", saved: "" });
	const next = () => Math.max(0, PRODUCTS[s.sku].stock + SIGN[s.type] * (Number(s.qty) || 0));
	return el("section", { class: "mx-auto w-full max-w-lg px-4 py-8" },
		Card(
			CardHeader(CardTitle("Stock movement")),
			CardContent(FieldGroup(
				Field(FieldLabel({ for: "inventory-02-sku" }, "Product"), Select({ value: [s, "sku"] },
					SelectTrigger({ id: "inventory-02-sku", class: "w-full" }, SelectValue()),
					SelectContent(Object.entries(PRODUCTS).map(([sku, product]) => SelectItem({ value: sku }, `${sku} · ${product.name}`))))),
				Field(FieldLabel("Type"), ToggleGroup({ type: "single", variant: "outline", value: [s, "type"], class: "w-full", "aria-label": "Movement type" },
					ToggleGroupItem({ value: "receive", class: "flex-1" }, "Receive"), ToggleGroupItem({ value: "ship", class: "flex-1" }, "Ship"), ToggleGroupItem({ value: "adjust", class: "flex-1" }, "Adjust"))),
				Field(FieldLabel({ for: "inventory-02-qty" }, "Quantity"), el("input", { id: "inventory-02-qty", type: "number", min: "0", class: "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30", value: () => String(s.qty), oninput: (event) => {
					s.qty = event.target.value;
				} })),
				Field(FieldLabel({ for: "inventory-02-reason" }, "Reason"), Textarea({ id: "inventory-02-reason", rows: 2, placeholder: "PO number, damage report…", bind: [s, "reason"] })),
				el("p", { class: "rounded-md bg-muted p-3 text-sm" }, () => `${PRODUCTS[s.sku].stock} → `, el("strong", { class: "tabular-nums" }, () => String(next())), " units after this movement"))),
			CardFooter({ class: "justify-between gap-2" },
				el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => s.saved),
				Button({ onclick: () => {
					s.saved = `Saved ${s.type} of ${s.qty} for ${s.sku}.`;
				} }, "Record movement"))));
}
