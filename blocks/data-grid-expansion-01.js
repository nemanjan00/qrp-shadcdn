/**
 * @block data-grid-expansion-01
 * @title Orders with line-item details
 * @description A DataGrid of orders where each row expands to show its line items and shipping note beneath it.
 * @categories data-grid-expansion, data-grid, ecommerce
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { ChevronDown, ChevronRight } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ChevronDown, ChevronRight });
const ORDERS = [
	{ id: "A-1042", customer: "Hana P.", total: 142, status: "shipped", lines: [["Merino socks ×2", 36], ["Rain shell", 106]], note: "Leave at reception." },
	{ id: "A-1043", customer: "Diego M.", total: 39, status: "processing", lines: [["Water bottle", 39]], note: "" },
	{ id: "A-1044", customer: "Ivy C.", total: 310, status: "shipped", lines: [["Trail boots", 160], ["Down vest", 120], ["Laces", 30]], note: "Gift wrap requested." }
];

export default function DataGridExpansion01() {
	const s = state({ expanded: {} });
	const columns = [
		{
			id: "expand",
			header: () => null,
			cell: ({ row }) => Button({ variant: "ghost", size: "icon-sm", "aria-label": () => (row.getIsExpanded() ? "Collapse" : "Expand"), onclick: row.getToggleExpandedHandler() },
				() => (row.getIsExpanded() ? I.ChevronDown() : I.ChevronRight())),
			size: 40,
			meta: {
				expandedContent: (order) => el("div", { class: "flex flex-col gap-2 py-3 ps-12 pe-4 text-sm" },
					el("ul", { class: "flex flex-col gap-1" }, order.lines.map(([name, price]) => el("li", { class: "flex justify-between gap-4 text-muted-foreground" }, el("span", {}, name), el("span", { class: "tabular-nums" }, `$${price}`)))),
					order.note ? el("p", { class: "text-xs italic" }, `Note: ${order.note}`) : null)
			}
		},
		{ accessorKey: "id", header: "Order", cell: (info) => el("span", { class: "font-mono text-xs" }, info.getValue()), size: 100 },
		{ accessorKey: "customer", header: "Customer", size: 160 },
		{ accessorKey: "status", header: "Status", cell: (info) => Badge({ variant: info.getValue() === "shipped" ? "success-light" : "warning-light", class: "capitalize" }, info.getValue()), size: 120 },
		{ accessorKey: "total", header: "Total", cell: (info) => el("span", { class: "block text-right tabular-nums" }, `$${info.getValue()}`), size: 90 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: ORDERS, getRowId: (row) => row.id, getRowCanExpand: () => true, manualPagination: true, state: { expanded: [s, "expanded"] } });
	return el("section", { class: "mx-auto w-full max-w-3xl px-4 py-8" },
		DataGrid({ table, recordCount: ORDERS.length }, () => DataGridContainer(DataGridScrollArea(DataGridTable()))));
}
