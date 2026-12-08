/**
 * @block data-grid-columns-01
 * @title Column visibility menu
 * @description A card-framed DataGrid of employees with a Columns menu to hide or show fields, sortable headers and a footer pager.
 * @categories data-grid-columns, data-grid, hr
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardAction, CardFooter, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridColumnHeader, DataGridColumnVisibility, DataGridPagination, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Settings2 } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Settings2 });
const PEOPLE = ["Aiko Tanaka", "Ben Okoro", "Clara Weiss", "Dev Patel", "Elif Kaya", "Felix Moreau", "Gita Rao", "Hugo Lind", "Ines Duarte", "Jon Berg"].map((name, index) => ({
	id: `e${index}`, name, team: ["Platform", "Design", "Growth", "Support"][index % 4], location: ["Lisbon", "Toronto", "Remote"][index % 3], started: `20${18 + (index % 7)}`, level: `L${3 + (index % 4)}`
}));

export default function DataGridColumns01() {
	const s = state({ pagination: { pageIndex: 0, pageSize: 5 }, sorting: [{ id: "name", desc: false }] });
	const header = (title) => ({ column }) => DataGridColumnHeader({ title, column, visibility: true });
	const columns = [
		{ accessorKey: "name", id: "name", header: header("Name"), cell: (info) => el("span", { class: "font-medium" }, info.getValue()), size: 170, enableHiding: false },
		{ accessorKey: "team", id: "team", header: header("Team"), size: 120 },
		{ accessorKey: "location", id: "location", header: header("Location"), size: 120 },
		{ accessorKey: "level", id: "level", header: header("Level"), size: 80 },
		{ accessorKey: "started", id: "started", header: header("Started"), size: 90 }
	];
	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: PEOPLE,
		pageCount: () => Math.ceil(PEOPLE.length / s.pagination.pageSize),
		getRowId: (row) => row.id,
		state: { pagination: [s, "pagination"], sorting: [s, "sorting"] }
	});
	return el("section", { class: "mx-auto w-full max-w-4xl px-4 py-8" },
		DataGrid({ table, recordCount: PEOPLE.length }, () => Card({ class: "w-full gap-3 py-3.5" },
			CardHeader({ class: "flex items-center justify-between px-3.5" },
				CardTitle("People"),
				CardAction(DataGridColumnVisibility({ table, trigger: Button({ variant: "outline", size: "sm" }, I.Settings2(), "Columns") }))),
			el("div", { class: "w-full border-y" }, DataGridScrollArea(DataGridTable())),
			CardFooter({ class: "border-none bg-transparent px-3.5 py-0" }, DataGridPagination()))));
}
