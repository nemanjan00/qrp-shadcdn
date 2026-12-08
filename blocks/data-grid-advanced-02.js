/**
 * @block data-grid-advanced-02
 * @title Spreadsheet-style budget grid
 * @description A budget DataGrid with pinned category column, editable monthly cells, computed row totals and a totals footer that recalculates as you type.
 * @categories data-grid-advanced, data-grid, finance
 */
import { el, state } from "@nemanjan00/qrp";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const MONTHS = ["Jan", "Feb", "Mar", "Apr"];
const INITIAL = [
	{ id: "rent", category: "Rent", values: [2400, 2400, 2400, 2400] },
	{ id: "payroll", category: "Payroll", values: [18200, 18200, 19100, 19100] },
	{ id: "tools", category: "Tools", values: [640, 655, 690, 702] },
	{ id: "ads", category: "Ads", values: [1500, 2200, 1800, 2600] }
];

export default function DataGridAdvanced02() {
	const s = state({ data: INITIAL.map((row) => ({ ...row, values: row.values.slice() })) });
	const rowOf = (id) => s.data.find((row) => row.id === id);
	const set = (id, month, value) => {
		const number = Number(value);
		if (Number.isFinite(number)) {
			s.data = s.data.map((row) => (row.id === id ? { ...row, values: row.values.map((entry, index) => (index === month ? number : entry)) } : row));
		}
	};
	const total = (values) => values.reduce((sum, value) => sum + value, 0);
	const monthTotal = (month) => s.data.reduce((sum, row) => sum + row.values[month], 0);
	const columns = [
		{ accessorKey: "category", id: "category", header: "Category", cell: (info) => el("span", { class: "font-medium" }, info.getValue()), size: 130, footer: () => el("span", { class: "font-semibold" }, "Total") },
		...MONTHS.map((month, index) => ({
			id: month,
			header: () => el("span", { class: "block text-right" }, month),
			cell: ({ row }) => el("input", {
				type: "number",
				class: "h-8 w-full rounded-sm bg-transparent px-1 text-right tabular-nums outline-none focus:bg-muted focus:ring-1 focus:ring-ring",
				"aria-label": `${row.original.category} ${month}`,
				value: () => String(rowOf(row.original.id).values[index]),
				onchange: (event) => set(row.original.id, index, event.target.value)
			}),
			footer: () => el("span", { class: "block text-right font-semibold tabular-nums" }, () => monthTotal(index).toLocaleString("en-US")),
			size: 110
		})),
		{ id: "total", header: () => el("span", { class: "block text-right" }, "Total"), cell: ({ row }) => el("span", { class: "block text-right font-medium tabular-nums" }, () => total(rowOf(row.original.id).values).toLocaleString("en-US")), footer: () => el("span", { class: "block text-right font-semibold tabular-nums" }, () => total(MONTHS.map((_, index) => monthTotal(index))).toLocaleString("en-US")), size: 120 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: INITIAL, getRowId: (row) => row.id, manualPagination: true, enableColumnPinning: true, initialState: { columnPinning: { start: ["category"], end: ["total"] } } });
	return el("section", { class: "mx-auto w-full max-w-4xl px-4 py-8" },
		DataGrid({ table, recordCount: INITIAL.length, tableLayout: { columnsPinnable: true, cellBorder: true } },
			() => DataGridContainer(DataGridScrollArea(DataGridTable()))));
}
