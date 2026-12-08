/**
 * @block data-grid-drag-drop-01
 * @title Reorderable priorities
 * @description A DataGrid whose rows reorder by dragging a grip handle, for ranking a backlog; the rank column updates as rows move.
 * @categories data-grid-drag-drop, data-grid, product
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTableDndRowHandle, DataGridTableDndRows, dataGridFeatures, restrictToVerticalAxis, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const move = (array, from, to) => {
	const next = array.slice();
	next.splice(to, 0, next.splice(from, 1)[0]);
	return next;
};

export default function DataGridDragDrop01() {
	const s = state({ data: [
		{ id: "f1", title: "Bulk edit for invoices", votes: 128, effort: "M" },
		{ id: "f2", title: "Saved filters", votes: 96, effort: "S" },
		{ id: "f3", title: "SSO for small teams", votes: 81, effort: "L" },
		{ id: "f4", title: "CSV import mapping", votes: 54, effort: "M" },
		{ id: "f5", title: "Dark mode for emails", votes: 22, effort: "S" }
	] });
	const ids = () => s.data.map((row) => row.id);
	const columns = [
		{ id: "drag", header: "", cell: () => DataGridTableDndRowHandle(), size: 32 },
		{ id: "rank", header: "#", cell: ({ row }) => el("span", { class: "text-muted-foreground tabular-nums" }, () => String(ids().indexOf(row.original.id) + 1)), size: 40 },
		{ accessorKey: "title", header: "Request", cell: (info) => el("span", { class: "font-medium" }, info.getValue()), size: 240 },
		{ accessorKey: "votes", header: "Votes", cell: (info) => el("span", { class: "tabular-nums" }, String(info.getValue())), size: 80 },
		{ accessorKey: "effort", header: "Effort", cell: (info) => Badge({ variant: "outline" }, info.getValue()), size: 80 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: () => s.data, getRowId: (row) => row.id, manualPagination: true });
	const handleDragEnd = ({ active, over }) => {
		if (active && over && active.id !== over.id) {
			s.data = move(s.data, ids().indexOf(active.id), ids().indexOf(over.id));
		}
	};
	return el("section", { class: "mx-auto w-full max-w-3xl px-4 py-8" },
		DataGrid({ table, recordCount: () => s.data.length }, () => DataGridContainer(DataGridScrollArea(
			DataGridTableDndRows({ handleDragEnd, dataIds: ids, modifiers: [restrictToVerticalAxis] })))));
}
