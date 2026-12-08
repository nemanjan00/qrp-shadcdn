/**
 * @block data-grid-editing-02
 * @title Task grid with inline status
 * @description A task DataGrid where status and assignee are changed in place through selects, and new rows are appended with an add-row footer.
 * @categories data-grid-editing, data-grid, project-management
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { Plus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Plus });
const STATUSES = [["todo", "To do"], ["doing", "In progress"], ["done", "Done"]];
const PEOPLE = [["nora", "Nora"], ["sam", "Sam"], ["ivy", "Ivy"]];

export default function DataGridEditing02() {
	const s = state({ next: 4, data: [
		{ id: "t1", title: "Write migration guide", status: "doing", owner: "nora" },
		{ id: "t2", title: "Audit color contrast", status: "todo", owner: "ivy" },
		{ id: "t3", title: "Remove legacy charts", status: "done", owner: "sam" }
	] });
	const update = (id, key, value) => {
		s.data = s.data.map((row) => (row.id === id ? { ...row, [key]: value } : row));
	};
	const picker = (key, options, label) => ({ row }) => Select({ value: () => (s.data.find((entry) => entry.id === row.original.id) || row.original)[key], onValueChange: (value) => update(row.original.id, key, value) },
		SelectTrigger({ size: "sm", class: "w-36", "aria-label": `${row.original.title} ${label}` }, SelectValue()),
		SelectContent(options.map(([value, text]) => SelectItem({ value }, text))));
	const columns = [
		{ accessorKey: "title", header: "Task", cell: (info) => el("span", { class: "font-medium" }, info.getValue()), size: 240 },
		{ accessorKey: "status", header: "Status", cell: picker("status", STATUSES, "status"), size: 160 },
		{ accessorKey: "owner", header: "Owner", cell: picker("owner", PEOPLE, "owner"), size: 160 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: () => s.data, getRowId: (row) => row.id, manualPagination: true });
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-8" },
		DataGrid({ table, recordCount: () => s.data.length }, () => DataGridContainer(DataGridScrollArea(DataGridTable()))),
		Button({ variant: "outline", size: "sm", class: "w-fit", onclick: () => {
			s.data = s.data.concat([{ id: `t${s.next}`, title: `New task ${s.next}`, status: "todo", owner: "nora" }]);
			s.next += 1;
		} }, I.Plus(), "Add task"));
}
