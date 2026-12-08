# ReUI primitives on qrp

`@nemanjan00/qrp-shadcdn/reui/<name>` (one entry per primitive: `/reui/data-grid`, `/reui/rating`, `/reui/code-block`…) ports ReUI's components (https://reui.io, MIT, Keenthemes): `Alert`, `Autocomplete`, `Badge`, `Cascader`, `CodeBlock`, `ColorPicker`, `DataGrid` (+ `DataGridCellSelection`), `DateSelector`, `EmojiPicker`, `EventCalendar`, `FileType`, `Filters`, `Frame`, `Gantt`, `IconStack`, `IconTile`, `Kanban`, `NumberField`, `PhoneInput`, `Rating`, `Scrollspy`, `SignaturePad`, `Sortable`, `Stepper`, `TimePicker`, `Timeline`, `Tree`. ReUI's 1265 free `c-*` examples are ported too and install as `@qrp/c-<family>-<n>`.

**Rule one: never guess a primitive's API.** Call `get_component(name)`, then `get_examples(name)` and read one example's source with `get_example`. The contracts below are first-try orientation; the API is the reference. React-only shapes in ReUI's docs translate as: JSX children → call arguments, `render={<X />}` → `as` (or the documented `render: X(…)`), `useState` → `state()`, React context → children passed as **thunks** where the API says so.

## DataGrid (the flagship)

TanStack Table v9 (`@tanstack/table-core`, an optional peer) with qrp state. It does not take `data`/`columns` directly:

```js
import { el, state } from "@nemanjan00/qrp";
import { DataGrid, DataGridColumnHeader, DataGridContainer, DataGridPagination, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";

const s = state({ pagination: { pageIndex: 0, pageSize: 10 }, sorting: [] });
const columns = [
	{ accessorKey: "name", header: ({ column }) => DataGridColumnHeader({ title: "Name", column }), cell: (info) => info.getValue() },
	{ accessorKey: "total", header: "Total", cell: (info) => `$${info.getValue().toFixed(2)}`, meta: { headerClassName: "text-end", cellClassName: "text-end tabular-nums" } }
];
const table = useDataGridTable({
	features: dataGridFeatures,
	columns,
	data: orders,                                 // or a thunk: () => s.orders
	getRowId: (row) => row.id,
	state: { pagination: [s, "pagination"], sorting: [s, "sorting"] }
});

DataGrid({ table, recordCount: orders.length }, () => el("div", { class: "flex w-full flex-col gap-2.5" },
	DataGridContainer(DataGridScrollArea(DataGridTable())),
	DataGridPagination()));
```

- DataGrid's children run inside the grid: pass them as a **thunk** (as above) so the parts find the grid while they are built.
- Column `header`/`cell` return qrp renderables (strings, nodes, arrays). A sortable column's header renders `DataGridColumnHeader`.
- Server data: `manualPagination: true`, `pageCount`/`rowCount`, `recordCount: total`, and fetch on the bound `pagination` state.
- Options: `tableLayout` (`{ headerSticky, columnsResizable, columnsPinnable, columnsDraggable, cellSelection, … }`), `isLoading` (skeleton rows), `emptyMessage`, `onRowClick`.
- Never a raw `el("table")` with mapped rows for data: the grid covers sticky headers, virtualization (`DataGridTableVirtual`, `@tanstack/virtual-core`) and selection.
- For a simple shadcn-style table, the main entry has `Table*` parts and `DataTable` (on qrp's `table()`).

## Filters

A filter bar over one query tree: `Filters({ fields, query: () => s.query, onQueryChange: (next) => { s.query = next; }, showClear: true })`. `variant: "advanced"` gives the nested builder. The query model and operators are exported as pure functions (`createFilterQuery`, `flattenFilterConditions`…). Apply each condition by its `operator`; honour negation.

## Kanban and Sortable

```js
Kanban({ value: [s, "columns"], getItemValue: (task) => task.id },
	KanbanBoard(list(() => Object.keys(s.columns), (key) => key, (key) => KanbanColumn({ value: key },
		KanbanColumnHandle(GripVerticalIcon()),
		KanbanColumnContent({ value: key }, list(() => s.columns[key], (task) => task.id, (task) =>
			KanbanItem({ value: task.id }, KanbanItemHandle(task.title))))))),
	KanbanOverlay({ class: "rounded-md border-2 border-dashed" }));
```

- `value` is `{ [column]: items[] }`; `KanbanColumnContent({ value })` must match its column's `value`; keep `KanbanOverlay`.
- `onValueChange` sees every live-preview move; `onValueCommit(next, meta)` fires once per drop (persist there).
- `Sortable({ value: [s, "items"], getItemValue, strategy: "vertical" | "horizontal" | "grid" }, list(…SortableItem({ value: id }, SortableItemHandle(…), …)))` for a flat reorder list.

## The rest, in one line each

- `Stepper({ defaultValue: 1 }, StepperNav(StepperItem({ step: 1 }, StepperTrigger(StepperIndicator("1")), StepperSeparator())), StepperPanel(StepperContent({ value: 1 }, …)))`.
- `Timeline({ defaultValue: 2 }, TimelineItem({ step: 1 }, TimelineHeader(TimelineDate("Mar"), TimelineTitle("Init")), TimelineIndicator(), TimelineSeparator(), TimelineContent("…")))`.
- `DateSelector({ value: [s, "due"], label: "Due date" })` (needs `date-fns`); `TimePicker({ value: [s, "time"], minuteStep: 15 })` with `"HH:mm"` strings, never a Date.
- `EventCalendar({ calendar: createEventCalendar({ defaultEvents, defaultView: "month" }), class: "h-[640px]" }, EventCalendarNav(), EventCalendarContent())`: give the root a height.
- `Gantt({ defaultEvents, resources, defaultScale: "month" }, GanttNav(), GanttView())`: give the root a height.
- Imperative control is `setApi: (api) => …` (Gantt, EventCalendar, SignaturePad, DataGridCellSelection: `api.goTo(date)`, `api.clear()`, `api.focusCell(…)`), never ReUI's `apiRef` `{ current }` box. Values are always `value` / `defaultValue` / `onValueChange` (Rating's too, PhoneInput's too: no `onChange`); classes are `class`, also in config objects (`offDays: { class }`).
- `Tree({ tree: createTree({ … }), indent: 20 }, list(() => tree.getItems(), (item) => item.getId(), (item) => TreeItem({ item }, TreeItemLabel())))`.
- `NumberField({ defaultValue: 5, min: 0, max: 100 }, NumberFieldGroup(NumberFieldDecrement(), NumberFieldInput(), NumberFieldIncrement()))`.
- `PhoneInput({ defaultCountry: "NL", value: [s, "phone"] })` (needs `libphonenumber-js`); the value is E.164.
- `ColorPicker({ value: [s, "color"], alpha: true })`; `Rating({ value: [s, "stars"], editable: true })`; `SignaturePad({ onValueChange }, SignaturePadArea(…))`.
- `Frame({ spacing: "default" }, FramePanel(FrameHeader(FrameTitle("Orders")), …))`: the operational panel; `Card` for marketing and bounded sections.
- `Badge({ variant: "success-light" }, "Paid")`, `Alert({ variant: "warning" }, AlertTitle(…), AlertDescription(…))`: the ReUI ones, from `/reui/badge` and `/reui/alert`.
- `CodeBlock({ code, language: "ts", showLineNumbers: true })` (needs `shiki`, loaded lazily).

## Examples are the fastest correct path

`get_examples("data-grid")` lists the `c-data-grid-*` examples with ReUI's labels; `get_example("c-data-grid-3")` returns its source. Install one with `npx shadcn@latest add @qrp/c-data-grid-3 --yes` (it lands in `components/examples/`) and adapt it.
