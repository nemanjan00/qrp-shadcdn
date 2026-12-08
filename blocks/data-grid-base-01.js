/**
 * @block data-grid-base-01
 * @title Invoices grid
 * @description ReUI's DataGrid with sortable column headers, status badges, right-aligned amounts and pagination over a list of invoices.
 * @categories data-grid-base, data-grid, billing
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridColumnHeader, DataGridContainer, DataGridPagination, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const CUSTOMERS = ["Brightwave", "Kestrel Labs", "Morrow & Pike", "Northline", "Quill Studio", "Halcyon", "Ferro Works"];
const STATUSES = ["paid", "open", "overdue"];
const INVOICES = Array.from({ length: 23 }, (_, index) => ({
	id: `INV-${String(1040 + index)}`,
	customer: CUSTOMERS[index % CUSTOMERS.length],
	issued: `2026-01-${String((index % 28) + 1).padStart(2, "0")}`,
	amount: 480 + ((index * 937) % 5200),
	status: STATUSES[(index * 7) % 3]
}));
const VARIANT = { paid: "success-light", open: "info-light", overdue: "destructive-light" };
const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default function DataGridBase01() {
	const s = state({ pagination: { pageIndex: 0, pageSize: 10 }, sorting: [{ id: "issued", desc: true }] });
	const columns = [
		{ accessorKey: "id", header: ({ column }) => DataGridColumnHeader({ title: "Invoice", column }), cell: (info) => el("span", { class: "font-mono text-xs" }, info.getValue()), size: 110 },
		{ accessorKey: "customer", header: ({ column }) => DataGridColumnHeader({ title: "Customer", column }), cell: (info) => el("span", { class: "font-medium" }, info.getValue()), size: 170 },
		{ accessorKey: "issued", header: ({ column }) => DataGridColumnHeader({ title: "Issued", column }), size: 120 },
		{ accessorKey: "status", header: ({ column }) => DataGridColumnHeader({ title: "Status", column }), cell: (info) => Badge({ variant: VARIANT[info.getValue()], class: "capitalize" }, info.getValue()), size: 110 },
		{ accessorKey: "amount", header: ({ column }) => DataGridColumnHeader({ title: "Amount", column }), cell: (info) => el("span", { class: "block text-right tabular-nums" }, money.format(info.getValue())), size: 120, meta: { headerClassName: "text-right [&>div]:justify-end" } }
	];
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: INVOICES,
		pageCount: () => Math.ceil(INVOICES.length / s.pagination.pageSize),
		getRowId: (row) => row.id,
		state: { pagination: [s, "pagination"], sorting: [s, "sorting"] }
	});
	return el("section", { class: "mx-auto w-full max-w-5xl px-4 py-8" },
		DataGrid({ table, recordCount: INVOICES.length }, () => el("div", { class: "w-full space-y-2.5" },
			DataGridContainer(DataGridScrollArea(DataGridTable())),
			DataGridPagination())));
}
