/**
 * @block data-grid-editing-01
 * @title Inline-editable price list
 * @description A DataGrid whose price and stock cells are inputs: edits commit on blur or Enter, changed rows are highlighted and a save bar counts pending changes.
 * @categories data-grid-editing, data-grid, ecommerce
 */
import { el, state } from "@nemanjan00/qrp";
import { Button, Input } from "@nemanjan00/qrp-shadcdn";
import { DataGrid, DataGridContainer, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const INITIAL = [
	{ id: "p1", name: "Oak shelf", price: 129, stock: 14 },
	{ id: "p2", name: "Steel stool", price: 79, stock: 32 },
	{ id: "p3", name: "Linen cushion", price: 35, stock: 8 },
	{ id: "p4", name: "Wall hook set", price: 18, stock: 120 }
];

export default function DataGridEditing01() {
	const s = state({ data: INITIAL.map((row) => ({ ...row })), saved: INITIAL.map((row) => ({ ...row })) });
	const changed = () => s.data.filter((row, index) => row.price !== s.saved[index].price || row.stock !== s.saved[index].stock);
	const commit = (id, key, value) => {
		const number = Number(value);
		if (Number.isFinite(number) && number >= 0) {
			s.data = s.data.map((row) => (row.id === id ? { ...row, [key]: number } : row));
		}
	};
	const editor = (key, label) => ({ row }) => Input({
		type: "number",
		min: "0",
		class: "h-8 w-24 text-right tabular-nums",
		"aria-label": `${row.original.name} ${label}`,
		value: () => String((s.data.find((entry) => entry.id === row.original.id) || row.original)[key]),
		onchange: (event) => commit(row.original.id, key, event.target.value),
		onkeydown: (event) => {
			if (event.key === "Enter") {
				event.target.blur();
			}
		}
	});
	const columns = [
		{ accessorKey: "name", header: "Product", cell: ({ row }) => el("span", { class: () => `font-medium ${changed().some((entry) => entry.id === row.original.id) ? "text-primary" : ""}` }, row.original.name), size: 200 },
		{ accessorKey: "price", header: "Price ($)", cell: editor("price", "price"), size: 130 },
		{ accessorKey: "stock", header: "Stock", cell: editor("stock", "stock"), size: 130 }
	];
	const table = useDataGridTable({ features: dataGridFeatures, columns, data: () => s.data, getRowId: (row) => row.id, manualPagination: true, autoResetPageIndex: false });
	return el("section", { class: "mx-auto flex w-full max-w-2xl flex-col gap-3 px-4 py-8" },
		DataGrid({ table, recordCount: () => s.data.length }, () => DataGridContainer(DataGridScrollArea(DataGridTable()))),
		el("div", { class: "flex items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2" },
			el("span", { class: "text-sm", "aria-live": "polite" }, () => (changed().length ? `${changed().length} unsaved change${changed().length === 1 ? "" : "s"}` : "All changes saved")),
			el("div", { class: "flex gap-2" },
				Button({ size: "sm", variant: "ghost", disabled: () => changed().length === 0, onclick: () => {
					s.data = s.saved.map((row) => ({ ...row }));
				} }, "Discard"),
				Button({ size: "sm", disabled: () => changed().length === 0, onclick: () => {
					s.saved = s.data.map((row) => ({ ...row }));
				} }, "Save"))));
}
