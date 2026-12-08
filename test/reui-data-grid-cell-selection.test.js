import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { mount } from "../index.js";
import {
	useDataGridTable, DataGrid, DataGridContainer, DataGridTable, DataGridCellSelection,
	serializeDataGridClipboardText, parseDataGridClipboardText, tileDataGridClipboardBlock,
	invertDataGridCellsChange, getDataGridActiveRegionGrid, buildDataGridClearDetails, buildDataGridPasteDetails
} from "../reui/index.js";

const ROWS = [
	{ id: "1", name: "Ada", age: 36 },
	{ id: "2", name: "Grace", age: 85 },
	{ id: "3", name: "Linus", age: 54 }
];

const columns = [
	{ accessorKey: "name", header: "Name", cell: (info) => info.getValue(), meta: { cellEdit: { control: "text" } } },
	{ accessorKey: "age", header: "Age", cell: (info) => String(info.getValue()), meta: { cellEdit: { parse: (raw) => (Number.isNaN(Number(raw)) ? undefined : Number(raw)), clearValue: 0 } } }
];

const flush = () => new Promise((resolve) => setTimeout(resolve, 20));

const render = (props = {}) => {
	const root = document.createElement("div");
	const handle = { api: null, changes: [] };

	document.body.append(root);
	mount(root, () => {
		handle.table = useDataGridTable({ columns, data: ROWS, getRowId: (row) => row.id });

		return DataGrid(Object.assign({
			table: handle.table,
			recordCount: ROWS.length,
			tableLayout: { cellSelection: true },
			onCellsChange: (details) => handle.changes.push(details)
		}, props), () => DataGridContainer(DataGridTable(), DataGridCellSelection({ setApi: (api) => {
			handle.api = api;
		} })));
	});
	handle.root = root;

	return handle;
};

test("clipboard text: TSV with Excel quoting round-trips", () => {
	const grid = [["a", "b\tc"], ["say \"hi\"", "line\nbreak"]];
	const text = serializeDataGridClipboardText(grid);

	assert.equal(text, "a\t\"b\tc\"\r\n\"say \"\"hi\"\"\"\t\"line\nbreak\"");
	assert.deepEqual(parseDataGridClipboardText(text), grid);
	assert.deepEqual(parseDataGridClipboardText("x\ty\r\n"), [["x", "y"]]);
});

test("tile and invert", () => {
	assert.deepEqual(tileDataGridClipboardBlock([["1", "2"]], 2, 3), [["1", "2", "1"], ["1", "2", "1"]]);

	const inverted = invertDataGridCellsChange({ source: "edit", changes: [{ rowId: "1", columnId: "age", row: {}, previousValue: 1, value: 2 }], rejected: [{}] });

	assert.equal(inverted.changes[0].value, 1);
	assert.equal(inverted.changes[0].previousValue, 2);
	assert.equal(inverted.rejected.length, 0);
});

test("the controller wires the table: focus, active descendant, region and batches", async() => {
	const grid = render();

	await flush();

	const table = grid.root.querySelector("table[data-slot=data-grid-table]");

	assert.equal(table.getAttribute("tabindex"), "0");
	assert.ok(grid.api && typeof grid.api.focusCell === "function");

	grid.api.focusCell("2", "name");
	await flush();

	assert.ok(document.activeElement === table);
	assert.equal(grid.root.querySelector("td[data-cell-focused]").getAttribute("data-col-id"), "name");

	grid.table.selectCellRange({ anchorRowId: "1", anchorColumnId: "name", focusRowId: "2", focusColumnId: "age" }, { mode: "replace" });
	assert.deepEqual(getDataGridActiveRegionGrid(grid.table), [["Ada", "36"], ["Grace", "85"]]);

	const cleared = buildDataGridClearDetails(grid.table, "clear", false);

	assert.equal(cleared.changes.length, 4);
	assert.equal(cleared.changes.find((change) => change.columnId === "age").value, 0);

	const pasted = buildDataGridPasteDetails(grid.table, [["Zed", "oops"]]);

	// A 1x2 block tiles over the 2x2 region: names land, "oops" is refused.
	assert.equal(pasted.details.changes.length, 2);
	assert.equal(pasted.details.rejected.length, 2);
	assert.equal(pasted.details.rejected[0].reason, "invalid");
	grid.root.remove();
});

test("Delete clears through onCellsChange; Escape drops the selection", async() => {
	const grid = render();

	await flush();
	grid.api.focusCell("1", "age");
	await flush();

	const table = grid.root.querySelector("table[data-slot=data-grid-table]");

	table.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true, cancelable: true }));
	assert.equal(grid.changes.length, 1);
	assert.equal(grid.changes[0].source, "clear");

	table.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
	assert.equal(grid.table.getCellSelectionBounds().length, 0);
	grid.root.remove();
});

test("without cellSelection the controller renders only its hidden anchor", () => {
	const root = document.createElement("div");

	document.body.append(root);
	mount(root, () => {
		const table = useDataGridTable({ columns, data: ROWS, getRowId: (row) => row.id });

		return DataGrid({ table, recordCount: ROWS.length }, () => DataGridContainer(DataGridTable(), DataGridCellSelection()));
	});

	const anchor = root.querySelector("[data-slot=data-grid-cell-selection]");

	assert.ok(anchor);
	assert.equal(anchor.hidden, true);
	assert.equal(root.querySelector("table").getAttribute("tabindex"), null);
	root.remove();
});
