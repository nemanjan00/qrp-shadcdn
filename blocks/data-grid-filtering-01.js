/**
 * @block data-grid-filtering-01
 * @title Search and status filters
 * @description A DataGrid with a toolbar: free-text search across columns and status toggles that filter the rows, with a result count and clear button.
 * @categories data-grid-filtering, data-grid, crm
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button, Input, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridPagination, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const STATUSES = ["lead", "trial", "customer", "churned"];
const COMPANIES = ["Brightwave", "Kestrel Labs", "Morrow & Pike", "Northline", "Quill Studio", "Halcyon", "Ferro Works", "Atlas Co", "Juniper", "Vela"].map((name, index) => ({
	id: `c${index}`, name, owner: ["Nora", "Sam", "Ivy"][index % 3], status: STATUSES[(index * 3) % 4], seats: 5 + ((index * 17) % 90)
}));

export default function DataGridFiltering01() {
	const s = state({ query: "", statuses: [], pagination: { pageIndex: 0, pageSize: 5 } });
	const rows = () => COMPANIES.filter((row) => (!s.statuses.length || s.statuses.includes(row.status)) &&
		`${row.name} ${row.owner}`.toLowerCase().includes(s.query.trim().toLowerCase()));
	const columns = [
		{ accessorKey: "name", header: "Company", cell: (info) => el("span", { class: "font-medium" }, info.getValue()), size: 180 },
		{ accessorKey: "owner", header: "Owner", size: 100 },
		{ accessorKey: "status", header: "Status", cell: (info) => Badge({ variant: "outline", class: "capitalize" }, info.getValue()), size: 110 },
		{ accessorKey: "seats", header: "Seats", cell: (info) => el("span", { class: "block text-right tabular-nums" }, String(info.getValue())), size: 80 }
	];
	const table = useDataGridTable({
		features: dataGridFeatures, columns, data: rows, getRowId: (row) => row.id,
		pageCount: () => Math.max(1, Math.ceil(rows().length / s.pagination.pageSize)),
		state: { pagination: [s, "pagination"] }
	});
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-8" },
		el("div", { class: "flex flex-col gap-2 sm:flex-row sm:items-center" },
			Input({ type: "search", placeholder: "Search company or owner", "aria-label": "Search", class: "sm:max-w-xs", bind: [s, "query"], oninput: () => {
				s.pagination = { ...s.pagination, pageIndex: 0 };
			} }),
			ToggleGroup({ type: "multiple", variant: "outline", size: "sm", value: [s, "statuses"], class: "flex-wrap", "aria-label": "Status" },
				STATUSES.map((status) => ToggleGroupItem({ value: status, class: "capitalize" }, status))),
			Button({ variant: "ghost", size: "sm", class: "sm:ml-auto", onclick: () => {
				s.query = "";
				s.statuses = [];
			} }, () => `Clear · ${rows().length} shown`)),
		DataGrid({ table, recordCount: () => rows().length }, () => el("div", { class: "w-full space-y-2.5" },
			DataGridContainer(DataGridScrollArea(DataGridTable())), DataGridPagination())));
}
