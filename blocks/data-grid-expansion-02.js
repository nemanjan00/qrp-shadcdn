/**
 * @block data-grid-expansion-02
 * @title Folder tree grid
 * @description A file-size report where folder rows expand to reveal their children, indented by depth, with expand-all and collapse-all controls.
 * @categories data-grid-expansion, data-grid, files
 */
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { ChevronRight, Folder, File } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ChevronRight, Folder, File });
const TREE = [
	{ id: "src", name: "src", size: 482, subRows: [
		{ id: "src/components", name: "components", size: 310, subRows: [{ id: "src/components/table.js", name: "table.js", size: 120 }, { id: "src/components/chart.js", name: "chart.js", size: 190 }] },
		{ id: "src/index.js", name: "index.js", size: 172 }
	] },
	{ id: "docs", name: "docs", size: 96, subRows: [{ id: "docs/README.md", name: "README.md", size: 96 }] },
	{ id: "package.json", name: "package.json", size: 2 }
];

export default function DataGridExpansion02() {
	const s = state({ expanded: { src: true } });
	const columns = [
		{
			accessorKey: "name",
			header: "Name",
			cell: ({ row }) => el("div", { class: "flex items-center gap-1.5", style: `padding-left: ${row.depth * 20}px` },
				row.getCanExpand()
					? Button({ variant: "ghost", size: "icon-xs", "aria-label": () => (row.getIsExpanded() ? "Collapse" : "Expand"), onclick: row.getToggleExpandedHandler() },
						I.ChevronRight({ class: () => `transition-transform ${row.getIsExpanded() ? "rotate-90" : ""}` }))
					: el("span", { class: "inline-block size-6" }),
				row.getCanExpand() ? I.Folder({ class: "size-4 text-muted-foreground" }) : I.File({ class: "size-4 text-muted-foreground" }),
				el("span", {}, row.original.name)),
			size: 280
		},
		{ accessorKey: "size", header: "Size (KB)", cell: (info) => el("span", { class: "block text-right tabular-nums" }, String(info.getValue())), size: 110 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: TREE, getRowId: (row) => row.id, getSubRows: (row) => row.subRows, manualPagination: true, state: { expanded: [s, "expanded"] } });
	return el("section", { class: "mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 py-8" },
		el("div", { class: "flex gap-2" },
			Button({ size: "sm", variant: "outline", onclick: () => {
				s.expanded = true;
			} }, "Expand all"),
			Button({ size: "sm", variant: "outline", onclick: () => {
				s.expanded = {};
			} }, "Collapse all")),
		DataGrid({ table, recordCount: TREE.length }, () => DataGridContainer(DataGridScrollArea(DataGridTable()))));
}
