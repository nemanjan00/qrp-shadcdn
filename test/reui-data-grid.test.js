import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, mount, state } from "../index.js";
import {
	useDataGridTable, DataGrid, DataGridContainer, DataGridScrollArea, DataGridTable, DataGridPagination,
	DataGridColumnHeader, DataGridTableRowSelect, DataGridTableRowSelectAll, useDataGrid, withDataGrid, getColumnHeaderLabel,
	DataGridTableDnd, DataGridTableDndRows, DataGridTableDndRowHandle
} from "../reui/index.js";

const PEOPLE = [
	{ id: "1", name: "Ada", age: 36 },
	{ id: "2", name: "Grace", age: 85 },
	{ id: "3", name: "Linus", age: 54 },
	{ id: "4", name: "Margaret", age: 87 },
	{ id: "5", name: "Ken", age: 81 },
	{ id: "6", name: "Barbara", age: 84 },
	{ id: "7", name: "Dennis", age: 70 }
];

const columns = [
	{ id: "select", header: () => DataGridTableRowSelectAll(), cell: ({ row }) => DataGridTableRowSelect({ row }), enableSorting: false, size: 40 },
	{ accessorKey: "name", header: ({ column }) => DataGridColumnHeader({ title: "Name", column }), cell: (info) => info.getValue(), size: 150 },
	{ accessorKey: "age", header: "Age", cell: (info) => String(info.getValue()), size: 80, meta: { cellClassName: "text-right" } }
];

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const render = (options = {}, layout = {}) => {
	const root = document.createElement("div");
	const handle = {};

	document.body.append(root);
	mount(root, () => {
		handle.table = useDataGridTable(Object.assign({
			columns,
			data: PEOPLE,
			getRowId: (row) => row.id,
			enableRowSelection: true,
			initialState: { pagination: { pageIndex: 0, pageSize: 5 } }
		}, options));

		return DataGrid({ table: handle.table, recordCount: () => handle.table.getPrePaginatedRowModel().rows.length, tableLayout: layout }, () => el("div", {},
			DataGridContainer(DataGridScrollArea(DataGridTable())),
			DataGridPagination()));
	});

	handle.root = root;
	handle.names = () => Array.from(root.querySelectorAll("tbody[data-slot=data-grid-table-body] tr")).map((row) => row.querySelector("td:not(:has([data-slot=checkbox]))").textContent);

	return handle;
};

test("DataGrid renders the ReUI table structure with one page of rows", () => {
	const { root, names } = render();
	const tableNode = root.querySelector("[data-slot=data-grid-table]");

	assert.ok(root.querySelector("[data-slot=data-grid] [data-slot=data-grid-scroll-area] [data-slot=scroll-area-viewport] [data-slot=data-grid-table-viewport]") !== null);
	assert.ok(tableNode.className.includes("border-separate"), "the grid keeps border-separate next to border-spacing-0");
	assert.ok(tableNode.className.includes("border-spacing-0"));
	assert.equal(tableNode.querySelectorAll("colgroup col").length, 3);
	assert.deepEqual(names(), ["Ada", "Grace", "Linus", "Margaret", "Ken"]);
	assert.equal(root.querySelector("tbody tr").getAttribute("data-row-id"), "1");
	assert.ok(root.querySelector("tbody td:nth-child(3)").className.includes("text-right"));
	assert.equal(root.querySelector("[data-slot=data-grid-pagination] .text-nowrap").textContent, "1 - 5 of 7");
});

test("a sortable header sorts the rows and reports aria-sort", () => {
	const { root, names } = render();
	const th = root.querySelector("th[data-col-id=name]");
	const button = th.querySelector("button");

	assert.equal(th.getAttribute("aria-sort"), "none");
	button.click();
	assert.equal(th.getAttribute("aria-sort"), "ascending");
	assert.deepEqual(names(), ["Ada", "Barbara", "Dennis", "Grace", "Ken"]);
	button.click();
	assert.equal(th.getAttribute("aria-sort"), "descending");
	assert.equal(names()[0], "Margaret");
	button.click();
	assert.equal(th.getAttribute("aria-sort"), "none");
	assert.equal(th.querySelector("svg").getAttribute("class").includes("lucide-chevrons-up-down"), true);
});

test("pagination moves between pages and resizes them", () => {
	const { root, names, table } = render();
	const pager = root.querySelector("[data-slot=data-grid-pagination]");
	const page2 = pager.querySelector("button[aria-label=\"Go to page 2\"]");

	assert.equal(pager.querySelector("button[aria-current=page]").textContent, "1");
	page2.click();
	assert.deepEqual(names(), ["Barbara", "Dennis"]);
	assert.equal(pager.querySelector(".text-nowrap").textContent, "6 - 7 of 7");
	assert.ok(pager.querySelector("button[aria-current=page]") === page2, "the page button survives the page change");
	table.setPageSize(10);
	assert.equal(names().length, 7);
	assert.equal(pager.querySelector("button[aria-label=\"Go to page 2\"]"), null, "one page: no page buttons");
});

test("row selection checkboxes select rows and drive select-all", () => {
	const { root, table } = render();
	const rowBoxes = () => Array.from(root.querySelectorAll("tbody [data-slot=checkbox]"));
	const all = root.querySelector("thead [data-slot=checkbox]");

	rowBoxes()[0].click();
	assert.equal(root.querySelector("tbody tr").getAttribute("data-state"), "selected");
	assert.equal(all.getAttribute("aria-checked"), "mixed");
	all.click();
	assert.equal(Object.keys(table.state.rowSelection).length, 5);
	assert.equal(all.getAttribute("aria-checked"), "true");
	assert.ok(rowBoxes().every((box) => box.getAttribute("aria-checked") === "true"));
});

test("data and columns thunks re-render the grid", () => {
	const s = state({ rows: PEOPLE.slice(0, 2), label: "Age" });
	const { root, names } = render({
		data: () => s.rows,
		columns: () => [columns[1], Object.assign({}, columns[2], { header: s.label })]
	});

	assert.deepEqual(names(), ["Ada", "Grace"]);
	s.rows = PEOPLE.slice(2, 4);
	assert.deepEqual(names(), ["Linus", "Margaret"]);
	s.label = "Years";
	assert.equal(root.querySelector("th[data-col-id=age]").textContent, "Years");
});

test("an empty table shows the empty row and the i18n label", () => {
	const root = document.createElement("div");

	document.body.append(root);
	mount(root, () => {
		const table = useDataGridTable({ columns, data: [] });

		return DataGrid({ table, recordCount: 0, i18n: { labels: { empty: "Nothing here" } } }, () => DataGridTable());
	});

	const cell = root.querySelector("[data-slot=data-grid-table-empty]");

	assert.equal(cell.textContent, "Nothing here");
	assert.equal(cell.closest("td").getAttribute("colspan"), "3");
});

test("pinned columns get sticky styles and pinned data attributes", async () => {
	const { root, table } = render({ initialState: { columnPinning: { start: ["name"], end: [] }, pagination: { pageIndex: 0, pageSize: 5 } } }, { columnsPinnable: true });

	await flush();

	const th = root.querySelector("th[data-col-id=name]");

	assert.equal(th.getAttribute("data-pinned"), "start");
	assert.equal(th.getAttribute("data-last-col"), "start");
	assert.equal(th.style.position, "sticky");
	assert.ok(root.querySelector("button[aria-label=\"Unpin Name column\"]") !== null);
	table.getColumn("name").pin(false);
	assert.equal(th.getAttribute("data-pinned"), null);
	assert.equal(root.querySelector("button[aria-label=\"Unpin Name column\"]"), null);
});

test("resizable columns write width variables and a filler strip", () => {
	const { root, table } = render({}, { columnsResizable: true });
	const tableNode = root.querySelector("[data-slot=data-grid-table]");

	assert.equal(tableNode.style.getPropertyValue("--col-name-size"), "150");
	assert.ok(root.querySelector("col[data-slot=data-grid-table-fill-col]") !== null);
	assert.ok(root.querySelector("th[data-slot=data-grid-table-fill-head-cell]") !== null);
	assert.equal(root.querySelectorAll("th [data-slot=data-grid-table-resize-handle]").length, 3);
	table.setColumnSizing({ name: 220 });
	assert.equal(tableNode.style.getPropertyValue("--col-name-size"), "220");
});

test("useDataGrid inside withDataGrid returns that grid, and labels resolve", () => {
	const fake = { table: null };

	assert.ok(withDataGrid(fake, () => useDataGrid()) === fake);

	const table = useDataGridTable({ columns, data: PEOPLE });

	assert.equal(getColumnHeaderLabel(table.getColumn("age")), "Age");
	assert.equal(getColumnHeaderLabel(table.getColumn("select")), "select");
});

test("loading skeletons render meta.skeleton once per row", () => {
	const root = document.createElement("div");
	const skeleton = el("span", { class: "sk" }, "…");

	document.body.append(root);
	mount(root, () => {
		const table = useDataGridTable({
			columns: [{ accessorKey: "name", header: "Name", meta: { skeleton } }],
			data: PEOPLE,
			initialState: { pagination: { pageIndex: 0, pageSize: 3 } }
		});

		return DataGrid({ table, recordCount: PEOPLE.length, isLoading: true }, () => DataGridTable());
	});

	assert.equal(root.querySelectorAll("tbody tr").length, 3);
	assert.equal(root.querySelectorAll("tbody .sk").length, 3, "every row gets its own copy");
});

test("rows are marked selected only when the caller enabled row selection", () => {
	const { root, table } = render({ enableRowSelection: undefined });

	table.getRow("1").toggleSelected(true);
	assert.equal(root.querySelector("tbody tr").getAttribute("data-state"), null);
});

const keydown = (target, code) => target.dispatchEvent(new KeyboardEvent("keydown", { code, key: code === "Space" ? " " : code, bubbles: true, cancelable: true }));

test("DataGridTableDnd gives every header a sortable grip and announces a keyboard drag", async () => {
	const root = document.createElement("div");
	const ends = [];
	const s = state({ order: ["name", "age"] });

	document.body.append(root);
	mount(root, () => {
		const table = useDataGridTable({
			columns: [columns[1], columns[2]],
			data: PEOPLE,
			state: { columnOrder: [s, "order"] }
		});

		return DataGrid({ table, recordCount: PEOPLE.length, tableLayout: { columnsDraggable: true } }, () => DataGridTableDnd({ handleDragEnd: (event) => ends.push(event) }));
	});

	const grips = root.querySelectorAll("th button[aria-roledescription=sortable]");
	const live = root.querySelector("[role=status][aria-live=assertive]");

	assert.equal(grips.length, 2);
	assert.equal(grips[0].getAttribute("aria-label"), "Drag to reorder");
	assert.ok(root.querySelector(`#${grips[0].getAttribute("aria-describedby")}`) !== null, "the grip points at the hidden instructions");
	keydown(grips[1], "Space");
	assert.equal(grips[1].getAttribute("aria-pressed"), "true");
	assert.ok(live.textContent.startsWith("Draggable item age"), live.textContent);
	assert.ok(root.querySelector("[data-slot=data-grid-table-viewport]").className.includes("cursor-grabbing"));
	await flush();
	keydown(window, "Escape");
	assert.equal(live.textContent, "Dragging was cancelled. Draggable item age was dropped.");
	assert.equal(grips[1].getAttribute("aria-pressed"), null);
	assert.equal(ends.length, 0);
	keydown(grips[0], "Enter");
	await flush();
	keydown(window, "Enter");
	assert.equal(ends.length, 1);
	assert.equal(ends[0].active.id, "name");
});

test("DataGridTableDndRows hands each row's grip its sortable and draws the carried row", async () => {
	const root = document.createElement("div");
	const ends = [];

	document.body.append(root);
	mount(root, () => {
		const table = useDataGridTable({
			columns: [{ id: "drag", cell: () => DataGridTableDndRowHandle(), size: 30 }, columns[1]],
			data: PEOPLE.slice(0, 3),
			getRowId: (row) => row.id,
			manualPagination: true
		});

		return DataGrid({ table, recordCount: 3, tableLayout: { rowsDraggable: true } }, () => DataGridTableDndRows({
			handleDragEnd: (event) => ends.push(event),
			dataIds: ["1", "2", "3"]
		}));
	});

	const grips = root.querySelectorAll("tbody button[aria-roledescription=sortable]");

	assert.equal(grips.length, 3);
	assert.equal(grips[0].getAttribute("aria-label"), "Drag to reorder row");
	grips[1].dispatchEvent(new PointerEvent("pointerdown", { button: 0, clientX: 5, clientY: 5, bubbles: true }));
	assert.equal(root.querySelector("tr[data-row-id=\"2\"]").getAttribute("data-dragging"), "true");
	await flush();
	assert.ok(document.body.querySelector("body > div table[aria-hidden=true]") !== null, "the carried row's clone is in <body>");
	document.dispatchEvent(new PointerEvent("pointerup", { button: 0, bubbles: true }));
	assert.equal(ends.length, 1);
	assert.equal(ends[0].active.id, "2");
	assert.equal(root.querySelector("tr[data-row-id=\"2\"]").getAttribute("data-dragging"), null);
	assert.equal(document.body.querySelector("body > div table[aria-hidden=true]"), null);
});
