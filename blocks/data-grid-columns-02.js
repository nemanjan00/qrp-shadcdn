/**
 * @block data-grid-columns-02
 * @title Pinned and resizable columns
 * @description A wide metrics grid with the name column pinned left, the total pinned right, resizable column widths and horizontal scrolling in between.
 * @categories data-grid-columns, data-grid, analytics
 */
import { el, state } from "@nemanjan00/qrp";
import { DataGrid, DataGridColumnHeader, DataGridContainer, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];
const REGIONS = ["North", "South", "East", "West", "Central", "Islands"].map((region, index) => {
	const values = MONTHS.map((_, month) => 40 + ((index + 1) * (month + 3) * 7) % 60);
	return { id: region.toLowerCase(), region, values, total: values.reduce((sum, value) => sum + value, 0) };
});

export default function DataGridColumns02() {
	const s = state({ sorting: [], columnPinning: { start: ["region"], end: ["total"] } });
	const columns = [
		{ accessorKey: "region", id: "region", header: ({ column }) => DataGridColumnHeader({ title: "Region", column }), cell: (info) => el("span", { class: "font-medium" }, info.getValue()), size: 140, enableResizing: true },
		...MONTHS.map((month, index) => ({
			id: month.toLowerCase(),
			accessorFn: (row) => row.values[index],
			header: ({ column }) => DataGridColumnHeader({ title: month, column }),
			cell: (info) => el("span", { class: "block text-right tabular-nums" }, String(info.getValue())),
			size: 90,
			enableResizing: true
		})),
		{ accessorKey: "total", id: "total", header: ({ column }) => DataGridColumnHeader({ title: "Total", column }), cell: (info) => el("span", { class: "block text-right font-semibold tabular-nums" }, String(info.getValue())), size: 100 }
	];
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: REGIONS,
		getRowId: (row) => row.id,
		enableColumnPinning: true,
		enableColumnResizing: true,
		columnResizeMode: "onChange",
		manualPagination: true,
		state: { sorting: [s, "sorting"], columnPinning: [s, "columnPinning"] }
	});
	return el("section", { class: "mx-auto w-full max-w-4xl px-4 py-8" },
		DataGrid({ table, recordCount: REGIONS.length, tableLayout: { columnsPinnable: true, columnsResizable: true, width: "fixed" } },
			() => DataGridContainer(DataGridScrollArea(DataGridTable()))));
}
