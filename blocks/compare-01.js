/**
 * @block compare-01
 * @title Product compare tray
 * @description Pick up to three products from a list; the selected ones line up in a side-by-side spec table with differences highlighted.
 * @categories compare, ecommerce
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Badge, Button, Checkbox, Label, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";

const MAX_SELECTED = 3;
const PRODUCTS = [
	{ id: "p1", name: "Aero 13", price: "$1,099", weight: "1.1 kg", battery: "14 h", screen: "13.3″ OLED" },
	{ id: "p2", name: "Aero 15", price: "$1,399", weight: "1.6 kg", battery: "12 h", screen: "15.6″ OLED" },
	{ id: "p3", name: "Studio 14", price: "$1,699", weight: "1.4 kg", battery: "16 h", screen: "14.2″ Mini-LED" },
	{ id: "p4", name: "Field 12", price: "$899", weight: "1.4 kg", battery: "20 h", screen: "12.4″ IPS" }
];
const SPECS = [["Price", "price"], ["Weight", "weight"], ["Battery", "battery"], ["Screen", "screen"]];

export default function Compare01() {
	const s = state({ selected: ["p1", "p3"] });
	const chosen = () => PRODUCTS.filter((product) => s.selected.includes(product.id));
	const toggle = (id, on) => {
		s.selected = on ? s.selected.concat([id]).slice(-MAX_SELECTED) : s.selected.filter((value) => value !== id);
	};
	const differs = (key) => new Set(chosen().map((product) => product[key])).size > 1;
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-16" },
		el("div", { class: "flex flex-wrap items-center justify-between gap-2" },
			el("h2", { class: "text-2xl font-semibold tracking-tight" }, "Compare laptops"),
			Badge({ variant: "secondary" }, () => `${s.selected.length} of ${MAX_SELECTED} selected`)),
		el("div", { class: "flex flex-wrap gap-4" }, PRODUCTS.map((product) => el("div", { class: "flex items-center gap-2" },
			Checkbox({ id: `compare-01-${product.id}`, checked: () => s.selected.includes(product.id), onCheckedChange: (on) => toggle(product.id, on === true) }),
			Label({ for: `compare-01-${product.id}` }, product.name)))),
		when(() => chosen().length > 0,
			() => el("div", { class: "overflow-x-auto rounded-lg border" }, Table(
				TableHeader(TableRow(TableHead("Spec"), list(chosen, (product) => product.id, (product) => TableHead(product.name)))),
				TableBody(SPECS.map(([label, key]) => TableRow({ class: () => (differs(key) ? "bg-primary/5" : "") },
					TableCell({ class: "font-medium" }, label),
					list(chosen, (product) => product.id, (product) => TableCell(product[key]))))))),
			() => el("p", { class: "text-sm text-muted-foreground" }, "Select products to compare.")),
		Button({ variant: "outline", class: "w-fit", onclick: () => {
			s.selected = [];
		} }, "Clear selection"));
}
