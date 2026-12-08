/**
 * @block data-grid-advanced-01
 * @title Account management grid
 * @description A full-featured DataGrid in a card: row selection with a bulk-action bar, sortable headers, column visibility, search and pagination together.
 * @categories data-grid-advanced, data-grid, admin
 */
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Badge, Button, Card, CardFooter, CardHeader, CardTitle, Input } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridColumnHeader, DataGridColumnVisibility, DataGridPagination, DataGridScrollArea, DataGridTable, DataGridTableRowSelect, DataGridTableRowSelectAll, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Settings2 } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Settings2 });
const NAMES = ["Aiko Tanaka", "Ben Okoro", "Clara Weiss", "Dev Patel", "Elif Kaya", "Felix Moreau", "Gita Rao", "Hugo Lind", "Ines Duarte", "Jon Berg", "Kira Sato", "Luca Bianchi"];
const ACCOUNTS = NAMES.map((name, index) => ({
	id: `u${index}`, name, initials: name.split(" ").map((part) => part[0]).join(""),
	email: `${name.split(" ")[0].toLowerCase()}@example.com`, role: ["Owner", "Admin", "Member", "Member", "Viewer"][index % 5],
	status: index % 4 === 3 ? "suspended" : "active", lastSeen: `${(index * 5) % 30 + 1}d ago`
}));

export default function DataGridAdvanced01() {
	const s = state({ query: "", rowSelection: {}, sorting: [{ id: "name", desc: false }], pagination: { pageIndex: 0, pageSize: 5 } });
	const rows = () => ACCOUNTS.filter((row) => `${row.name} ${row.email}`.toLowerCase().includes(s.query.toLowerCase()));
	const selected = () => Object.keys(s.rowSelection).filter((id) => s.rowSelection[id]).length;
	const header = (title) => ({ column }) => DataGridColumnHeader({ title, column, visibility: true });
	const columns = [
		{ id: "select", header: () => DataGridTableRowSelectAll(), cell: ({ row }) => DataGridTableRowSelect({ row }), enableSorting: false, enableHiding: false, size: 32 },
		{ accessorKey: "name", id: "name", header: header("User"), enableHiding: false, size: 230, cell: ({ row }) => el("div", { class: "flex items-center gap-2" },
			Avatar({ class: "size-7" }, AvatarFallback({ class: "text-[10px]" }, row.original.initials)),
			el("div", { class: "flex min-w-0 flex-col" }, el("span", { class: "truncate font-medium" }, row.original.name), el("span", { class: "truncate text-xs text-muted-foreground" }, row.original.email))) },
		{ accessorKey: "role", id: "role", header: header("Role"), size: 100 },
		{ accessorKey: "status", id: "status", header: header("Status"), size: 110, cell: (info) => Badge({ variant: info.getValue() === "active" ? "success-light" : "destructive-light", class: "capitalize" }, info.getValue()) },
		{ accessorKey: "lastSeen", id: "lastSeen", header: header("Last seen"), size: 100, enableSorting: false }
	];
	const table = useDataGridTable({
		features: dataGridFeatures, columns, data: rows, getRowId: (row) => row.id, enableRowSelection: true,
		pageCount: () => Math.max(1, Math.ceil(rows().length / s.pagination.pageSize)),
		state: { rowSelection: [s, "rowSelection"], sorting: [s, "sorting"], pagination: [s, "pagination"] }
	});
	return el("section", { class: "mx-auto w-full max-w-5xl px-4 py-8" },
		DataGrid({ table, recordCount: () => rows().length }, () => Card({ class: "w-full gap-3 py-3.5" },
			CardHeader({ class: "flex flex-wrap items-center gap-2 px-3.5" },
				CardTitle({ class: "mr-auto" }, "Accounts"),
				Input({ type: "search", placeholder: "Search users", "aria-label": "Search users", class: "h-8 w-full sm:w-56", bind: [s, "query"] }),
				DataGridColumnVisibility({ table, trigger: Button({ variant: "outline", size: "sm" }, I.Settings2(), "Columns") })),
			() => (selected() ? el("div", { class: "mx-3.5 flex items-center gap-2 rounded-md bg-muted px-3 py-1.5 text-sm" },
				`${selected()} selected`,
				Button({ size: "xs", variant: "outline", class: "ml-auto" }, "Change role"),
				Button({ size: "xs", variant: "destructive" }, "Suspend")) : null),
			el("div", { class: "w-full border-y" }, DataGridScrollArea(DataGridTable())),
			CardFooter({ class: "border-none bg-transparent px-3.5 py-0" }, DataGridPagination()))));
}
