/**
 * @block data-grid-drag-drop-02
 * @title Reorderable columns
 * @description A DataGrid whose column headers drag to reorder, with the current column order shown above the grid and a reset action.
 * @categories data-grid-drag-drop, data-grid
 */
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTableDnd, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const ROWS = [
	{ id: "o1", order: "#5821", customer: "Hana P.", city: "Osaka", items: 3, total: "$142" },
	{ id: "o2", order: "#5822", customer: "Diego M.", city: "Lima", items: 1, total: "$39" },
	{ id: "o3", order: "#5823", customer: "Ivy C.", city: "Leeds", items: 5, total: "$310" },
	{ id: "o4", order: "#5824", customer: "Omar H.", city: "Doha", items: 2, total: "$88" }
];
const DEFAULT_ORDER = ["order", "customer", "city", "items", "total"];
const LABELS = { order: "Order", customer: "Customer", city: "City", items: "Items", total: "Total" };
const move = (array, from, to) => {
	const next = array.slice();
	next.splice(to, 0, next.splice(from, 1)[0]);
	return next;
};

export default function DataGridDragDrop02() {
	const s = state({ columnOrder: DEFAULT_ORDER.slice() });
	const columns = DEFAULT_ORDER.map((key) => ({ accessorKey: key, id: key, header: LABELS[key], size: key === "customer" ? 160 : 100 }));
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: ROWS, getRowId: (row) => row.id, manualPagination: true, state: { columnOrder: [s, "columnOrder"] } });
	const handleDragEnd = ({ active, over }) => {
		if (active && over && active.id !== over.id) {
			s.columnOrder = move(s.columnOrder, s.columnOrder.indexOf(active.id), s.columnOrder.indexOf(over.id));
		}
	};
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-8" },
		el("div", { class: "flex flex-wrap items-center justify-between gap-2 text-sm" },
			el("span", { class: "text-muted-foreground" }, () => `Order: ${s.columnOrder.map((key) => LABELS[key]).join(" → ")}`),
			Button({ size: "sm", variant: "outline", onclick: () => {
				s.columnOrder = DEFAULT_ORDER.slice();
			} }, "Reset")),
		DataGrid({ table, recordCount: ROWS.length, tableLayout: { columnsDraggable: true } }, () => DataGridContainer(DataGridScrollArea(DataGridTableDnd({ handleDragEnd })))));
}
