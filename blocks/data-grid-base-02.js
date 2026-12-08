/**
 * @block data-grid-base-02
 * @title Selectable inventory grid
 * @description A DataGrid with row-selection checkboxes, a select-all header, a selection summary above the grid and dense row spacing.
 * @categories data-grid-base, data-grid, inventory
 */
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridPagination, DataGridScrollArea, DataGridTable, DataGridTableRowSelect, DataGridTableRowSelectAll, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const ITEMS = Array.from({ length: 18 }, (_, index) => ({
	id: `SKU-${3100 + index}`,
	name: ["Desk lamp", "Monitor arm", "Cable tray", "Footrest", "Webcam cover", "USB hub"][index % 6] + (index > 5 ? ` v${Math.floor(index / 6) + 1}` : ""),
	stock: (index * 13) % 90,
	location: ["A1", "A2", "B4", "C3"][index % 4]
}));

export default function DataGridBase02() {
	const s = state({ pagination: { pageIndex: 0, pageSize: 5 }, sorting: [], rowSelection: {} });
	const columns = [
		{ id: "select", header: () => DataGridTableRowSelectAll(), cell: ({ row }) => DataGridTableRowSelect({ row }), enableSorting: false, size: 32 },
		{ accessorKey: "id", header: "SKU", cell: (info) => el("span", { class: "font-mono text-xs" }, info.getValue()), size: 100 },
		{ accessorKey: "name", header: "Item", size: 180 },
		{ accessorKey: "location", header: "Bin", size: 70 },
		{ accessorKey: "stock", header: "On hand", cell: (info) => el("span", { class: `block text-right tabular-nums ${info.getValue() < 10 ? "text-destructive" : ""}` }, String(info.getValue())), size: 90, meta: { headerClassName: "text-right" } }
	];
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: ITEMS,
		pageCount: () => Math.ceil(ITEMS.length / s.pagination.pageSize),
		getRowId: (row) => row.id,
		state: { pagination: [s, "pagination"], sorting: [s, "sorting"], rowSelection: [s, "rowSelection"] },
		enableRowSelection: true
	});
	const selected = () => Object.keys(s.rowSelection).filter((id) => s.rowSelection[id]).length;
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-8" },
		el("div", { class: "flex min-h-8 items-center justify-between gap-2" },
			el("span", { class: "text-sm text-muted-foreground", "aria-live": "polite" }, () => (selected() ? `${selected()} selected` : `${ITEMS.length} items`)),
			Button({ size: "sm", variant: "outline", disabled: () => selected() === 0 }, "Reorder selected")),
		DataGrid({ table, recordCount: ITEMS.length, tableLayout: { dense: true } }, () => el("div", { class: "w-full space-y-2.5" },
			DataGridContainer(DataGridScrollArea(DataGridTable())),
			DataGridPagination())));
}
