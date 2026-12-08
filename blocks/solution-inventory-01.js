/**
 * @block solution-inventory-01
 * @title Stock overview
 * @description Inventory KPIs (SKUs, stock value, low-stock count), a low-stock table with reorder buttons and a warehouse filter.
 * @categories solution-inventory, inventory, dashboard
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";

const ITEMS = [
	{ sku: "BX-100", name: "Shipping box S", warehouse: "north", stock: 40, min: 200 },
	{ sku: "TP-220", name: "Packing tape", warehouse: "north", stock: 12, min: 60 },
	{ sku: "LB-310", name: "Thermal labels", warehouse: "south", stock: 900, min: 500 },
	{ sku: "BW-415", name: "Bubble wrap roll", warehouse: "south", stock: 6, min: 20 },
	{ sku: "GL-520", name: "Nitrile gloves", warehouse: "north", stock: 150, min: 100 }
];

export default function SolutionInventory01() {
	const s = state({ warehouse: "all", ordered: [] });
	const scoped = () => ITEMS.filter((item) => s.warehouse === "all" || item.warehouse === s.warehouse);
	const low = () => scoped().filter((item) => item.stock < item.min);
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex items-center justify-between gap-2" },
			el("h2", { class: "text-xl font-semibold" }, "Inventory"),
			Select({ value: [s, "warehouse"] },
				SelectTrigger({ class: "w-40", "aria-label": "Warehouse" }, SelectValue()),
				SelectContent(SelectItem({ value: "all" }, "All warehouses"), SelectItem({ value: "north" }, "North"), SelectItem({ value: "south" }, "South")))),
		el("div", { class: "grid gap-4 sm:grid-cols-3" },
			Card(CardHeader(CardDescription("SKUs"), CardTitle({ class: "text-2xl tabular-nums" }, () => String(scoped().length)))),
			Card(CardHeader(CardDescription("Units on hand"), CardTitle({ class: "text-2xl tabular-nums" }, () => scoped().reduce((sum, item) => sum + item.stock, 0).toLocaleString("en-US")))),
			Card(CardHeader(CardDescription("Below minimum"), CardTitle({ class: "text-2xl tabular-nums text-destructive" }, () => String(low().length))))),
		Card(
			CardHeader(CardTitle({ class: "text-base" }, "Needs reordering")),
			CardContent(el("div", { class: "overflow-x-auto" }, Table(
				TableHeader(TableRow(TableHead("SKU"), TableHead("Item"), TableHead({ class: "text-right" }, "Stock"), TableHead({ class: "text-right" }, "Min"), TableHead())),
				TableBody(list(low, (item) => item.sku, (item) => TableRow(
					TableCell({ class: "font-mono text-xs" }, item.sku),
					TableCell(item.name),
					TableCell({ class: "text-right tabular-nums" }, Badge({ variant: "destructive" }, String(item.stock))),
					TableCell({ class: "text-right tabular-nums" }, String(item.min)),
					TableCell({ class: "text-right" }, Button({ size: "sm", variant: "outline", disabled: () => s.ordered.includes(item.sku), onclick: () => {
						s.ordered = s.ordered.concat([item.sku]);
					} }, () => (s.ordered.includes(item.sku) ? "Ordered" : "Reorder")))))))))));
}
