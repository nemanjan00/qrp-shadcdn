/**
 * @block data-grid-grouping-01
 * @title Grouped expenses
 * @description Expenses grouped by category in collapsible sections, each group header showing its count and subtotal, with a grand total footer.
 * @categories data-grid-grouping, data-grid, finance
 */
import { el, state } from "@nemanjan00/qrp";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";
import { ChevronRight } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ChevronRight });
const EXPENSES = [
	{ id: 1, category: "Travel", item: "Flight to Berlin", amount: 312 },
	{ id: 2, category: "Travel", item: "Hotel, 2 nights", amount: 268 },
	{ id: 3, category: "Software", item: "Design tool seats", amount: 144 },
	{ id: 4, category: "Software", item: "Error tracking", amount: 89 },
	{ id: 5, category: "Meals", item: "Team lunch", amount: 186 },
	{ id: 6, category: "Software", item: "CI minutes", amount: 52 }
];
const GROUPS = Array.from(new Set(EXPENSES.map((row) => row.category))).map((category) => ({ category, rows: EXPENSES.filter((row) => row.category === category) }));
const money = (value) => `$${value.toLocaleString("en-US")}`;

export default function DataGridGrouping01() {
	const s = state({ open: { Travel: true, Software: true, Meals: false } });
	return el("section", { class: "mx-auto w-full max-w-2xl px-4 py-8" },
		el("div", { class: "overflow-hidden rounded-lg border" }, Table(
			TableHeader(TableRow(TableHead("Item"), TableHead({ class: "text-right" }, "Amount"))),
			GROUPS.map((group) => TableBody({ class: "border-b last:border-0" },
				TableRow({ class: "bg-muted/50 hover:bg-muted/50" }, TableCell({ colspan: 2, class: "p-0" }, el("button", {
					type: "button",
					class: "flex w-full items-center gap-2 px-2 py-2 text-left font-medium",
					"aria-expanded": () => String(Boolean(s.open[group.category])),
					onclick: () => {
						s.open = { ...s.open, [group.category]: !s.open[group.category] };
					}
				},
				I.ChevronRight({ class: () => `size-4 transition-transform ${s.open[group.category] ? "rotate-90" : ""}` }),
				group.category,
				el("span", { class: "text-xs font-normal text-muted-foreground" }, `${group.rows.length} items`),
				el("span", { class: "ml-auto tabular-nums" }, money(group.rows.reduce((sum, row) => sum + row.amount, 0)))))),
				group.rows.map((row) => TableRow({ hidden: () => !s.open[group.category] },
					TableCell({ class: "pl-8" }, row.item),
					TableCell({ class: "text-right tabular-nums" }, money(row.amount)))))),
			TableFooter(TableRow(TableCell({ class: "font-semibold" }, "Total"), TableCell({ class: "text-right font-semibold tabular-nums" }, money(EXPENSES.reduce((sum, row) => sum + row.amount, 0))))))));
}
