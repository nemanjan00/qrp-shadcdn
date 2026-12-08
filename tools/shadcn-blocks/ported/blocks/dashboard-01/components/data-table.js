// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block dashboard-01: dashboard-01/components/data-table.tsx.
// By hand: TanStack Table's row model (pagination, selection, column
// visibility) is plain qrp state and derived rows; dnd-kit's sortable rows are
// a pointer drag on the grip plus dnd-kit's accessibility markup (sortable
// role description, hidden instructions, live region); zod's schema is the
// shape documented below.
import { el, state, list, when } from "@nemanjan00/qrp";
import { Area, AreaChart, Badge, Button, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, Checkbox, Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Separator, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, TabsContent, TabsList, TabsTrigger, XAxis, toast, useIsMobile } from "@nemanjan00/qrp-shadcdn";
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconChevronsLeft, IconChevronsRight, IconCircleCheckFilled, IconDotsVertical, IconGripVertical, IconLayoutColumns, IconLoader, IconPlus, IconTrendingUp } from "../../../lib/tabler.js";

/**
 * A row (shadcn validates it with zod):
 * @typedef {{ id: number, header: string, type: string, status: string, target: string, limit: string, reviewer: string }} Row
 */

const PAGE_SIZES = [10, 20, 30, 40, 50];
const SAVE_MS = 1000;
// Columns the "Customize Columns" menu can hide (accessor columns that allow it).
const HIDEABLE = ["type", "status", "target", "limit", "reviewer"];
// dnd-kit's defaults, so screen readers hear the same thing.
const DND_INSTRUCTIONS = "\n    To pick up a draggable item, press the space bar.\n    While dragging, use the arrow keys to move the item.\n    Press space again to drop the item in its new position, or press escape to cancel.\n  ";
const DRAG_THRESHOLD = 4;

let dndInstances = 0;

const move = (array, from, to) => {
	const next = array.slice();
	next.splice(to, 0, next.splice(from, 1)[0]);
	return next;
};

const saveToast = (item) => (event) => {
	event.preventDefault();
	toast.promise(new Promise((resolve) => setTimeout(resolve, SAVE_MS)), {
		loading: `Saving ${item.header}`,
		success: "Done",
		error: "Error"
	});
};

const NumberCell = (item, key, label) => el("form", { onsubmit: saveToast(item) },
	Label({ for: `${item.id}-${key}`, class: "sr-only" }, label),
	Input({
		class: "h-8 w-16 border-transparent bg-transparent text-right shadow-none hover:bg-input/30 focus-visible:border focus-visible:bg-background dark:bg-transparent dark:hover:bg-input/30 dark:focus-visible:bg-input/30",
		value: item[key],
		id: `${item.id}-${key}`
	}));

const ReviewerCell = (item) => {
	if (item.reviewer !== "Assign reviewer") {
		return item.reviewer;
	}
	return [
		Label({ for: `${item.id}-reviewer`, class: "sr-only" }, "Reviewer"),
		Select(
			SelectTrigger({ class: "w-38 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate", size: "sm", id: `${item.id}-reviewer` }, SelectValue({ placeholder: "Assign reviewer" })),
			SelectContent({ position: "item-aligned", align: "end" }, SelectItem({ value: "Eddie Lake" }, "Eddie Lake"), SelectItem({ value: "Jamik Tashpulatov" }, "Jamik Tashpulatov")))
	];
};

const ActionsCell = () => DropdownMenu(
	DropdownMenuTrigger({ asChild: true }, Button({ variant: "ghost", class: "flex size-8 text-muted-foreground data-[state=open]:bg-muted", size: "icon" },
		IconDotsVertical(), el("span", { class: "sr-only" }, "Open menu"))),
	DropdownMenuContent({ align: "end", class: "w-32" },
		DropdownMenuItem("Edit"), DropdownMenuItem("Make a copy"), DropdownMenuItem("Favorite"), DropdownMenuSeparator(), DropdownMenuItem({ variant: "destructive" }, "Delete")));

/**
 * @param {object} props
 * @param {Row[]} props.data
 */
export function DataTable({
	data: initialData
} = {}) {
	const describedBy = `DndDescribedBy-${dndInstances}`;
	const liveRegion = `DndLiveRegion-${dndInstances}`;
	dndInstances += 1;
	const s = state({
		data: initialData,
		selected: {},
		hidden: {},
		pageIndex: 0,
		pageSize: 10,
		view: "outline",
		dragging: null,
		announcement: ""
	});
	const pageCount = () => Math.max(1, Math.ceil(s.data.length / s.pageSize));
	const pageRows = () => s.data.slice(s.pageIndex * s.pageSize, (s.pageIndex + 1) * s.pageSize);
	const visible = (column) => !s.hidden[column];
	const selectedCount = () => s.data.filter((row) => s.selected[row.id]).length;
	const pageSelection = () => {
		const rows = pageRows();
		const count = rows.filter((row) => s.selected[row.id]).length;
		if (count && count === rows.length) {
			return true;
		}
		return count ? "indeterminate" : false;
	};
	const setPage = (index) => {
		s.pageIndex = Math.min(pageCount() - 1, Math.max(0, index));
	};

	// dnd-kit's sortable rows: drag the grip past a few pixels and the row
	// follows the pointer; it drops between the rows it crosses.
	const startDrag = (item) => (event) => {
		const row = event.currentTarget.closest("tr");
		const body = row.parentElement;
		const startY = event.clientY;
		const fromIndex = s.data.findIndex((entry) => entry.id === item.id);
		const rows = Array.from(body.children);
		const midpoints = rows.map((node) => {
			const box = node.getBoundingClientRect();
			return box.top + box.height / 2;
		});
		const offsetOf = rows.indexOf(row);
		const onMove = (moveEvent) => {
			const delta = moveEvent.clientY - startY;
			if (s.dragging === null && Math.abs(delta) < DRAG_THRESHOLD) {
				return;
			}
			s.dragging = item.id;
			row.style.transform = `translate3d(0, ${delta}px, 0)`;
		};
		const onUp = (upEvent) => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			row.style.transform = "";
			if (s.dragging === null) {
				return;
			}
			const over = midpoints.filter((mid) => mid < upEvent.clientY).length - 1;
			const target = Math.max(0, Math.min(rows.length - 1, over < offsetOf ? over + 1 : over));
			const toIndex = s.pageIndex * s.pageSize + target;
			if (toIndex !== fromIndex) {
				s.data = move(s.data, fromIndex, toIndex);
			}
			s.announcement = `Draggable item ${item.id} was dropped over droppable area ${s.data[toIndex].id}`;
			s.dragging = null;
		};
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
	};

	const DragHandle = (item) => Button({
		role: "button",
		tabindex: "0",
		"aria-disabled": "false",
		"aria-roledescription": "sortable",
		"aria-describedby": describedBy,
		variant: "ghost",
		size: "icon",
		class: "size-7 text-muted-foreground hover:bg-transparent",
		onpointerdown: startDrag(item)
	}, IconGripVertical({ class: "size-3 text-muted-foreground" }), el("span", { class: "sr-only" }, "Drag to reorder"));

	const centered = (node) => el("div", { class: "flex items-center justify-center" }, node);
	const COLUMNS = [
		{ id: "drag", head: () => null, cell: DragHandle },
		{ id: "select", head: () => centered(Checkbox({ checked: pageSelection, "aria-label": "Select all", onCheckedChange: (value) => {
			s.selected = { ...s.selected, ...Object.fromEntries(pageRows().map((row) => [row.id, value === true])) };
		} })), cell: (item) => centered(Checkbox({ checked: () => Boolean(s.selected[item.id]), "aria-label": "Select row", onCheckedChange: (value) => {
			s.selected = { ...s.selected, [item.id]: value === true };
		} })) },
		{ id: "header", head: () => "Header", cell: (item) => TableCellViewer({ item }) },
		{ id: "type", head: () => "Section Type", cell: (item) => el("div", { class: "w-32" }, Badge({ variant: "outline", class: "px-1.5 text-muted-foreground" }, item.type)) },
		{ id: "status", head: () => "Status", cell: (item) => Badge({ variant: "outline", class: "px-1.5 text-muted-foreground" },
			item.status === "Done" ? IconCircleCheckFilled({ class: "fill-green-500 dark:fill-green-400" }) : IconLoader(), item.status) },
		{ id: "target", head: () => el("div", { class: "w-full text-right" }, "Target"), cell: (item) => NumberCell(item, "target", "Target") },
		{ id: "limit", head: () => el("div", { class: "w-full text-right" }, "Limit"), cell: (item) => NumberCell(item, "limit", "Limit") },
		{ id: "reviewer", head: () => "Reviewer", cell: ReviewerCell },
		{ id: "actions", head: () => null, cell: ActionsCell }
	];
	const columns = () => COLUMNS.filter((column) => visible(column.id));

	// dnd-kit's DndContext renders its hidden instructions and announcer
	// right after the table it wraps.
	const accessibility = [
		el("div", { id: describedBy, style: "display: none;" }, DND_INSTRUCTIONS),
		el("div", { id: liveRegion, role: "status", "aria-live": "assertive", "aria-atomic": "true", style: "position: fixed; top: 0px; left: 0px; width: 1px; height: 1px; margin: -1px; border: 0px; padding: 0px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); clip-path: inset(100%); white-space: nowrap;" }, () => s.announcement)
	];
	const table = el("div", { class: "overflow-hidden rounded-lg border" }, Table(
		TableHeader({ class: "sticky top-0 z-10 bg-muted" }, TableRow(list(columns, (column) => column.id, (column) => TableHead({ colspan: "1" }, column.head())))),
		TableBody({ class: "**:data-[slot=table-cell]:first:w-8" },
			when(() => s.data.length > 0,
				() => list(pageRows, (item) => item.id, (item) => TableRow({
					// React writes `data-state={selected && "selected"}`: "false" when not.
					"data-state": () => (s.selected[item.id] ? "selected" : "false"),
					"data-dragging": () => String(s.dragging === item.id),
					class: "relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:opacity-80"
				}, list(columns, (column) => column.id, (column) => TableCell(column.cell(item))))),
				() => TableRow(TableCell({ colspan: String(COLUMNS.length), class: "h-24 text-center" }, "No results."))))),
	accessibility);

	const pager = (label, props, icon, onclick, disabled) => Button({ variant: "outline", ...props, onclick, disabled }, el("span", { class: "sr-only" }, label), icon());

	return Tabs({ value: [s, "view"], class: "w-full flex-col justify-start gap-6" },
		el("div", { class: "flex items-center justify-between px-4 lg:px-6" },
			Label({ for: "view-selector", class: "sr-only" }, "View"),
			Select({ defaultValue: "outline" },
				SelectTrigger({ class: "flex w-fit @4xl/main:hidden", size: "sm", id: "view-selector" }, SelectValue({ placeholder: "Select a view" })),
				SelectContent(
					SelectItem({ value: "outline" }, "Outline"),
					SelectItem({ value: "past-performance" }, "Past Performance"),
					SelectItem({ value: "key-personnel" }, "Key Personnel"),
					SelectItem({ value: "focus-documents" }, "Focus Documents"))),
			TabsList({ class: "hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:bg-muted-foreground/30 **:data-[slot=badge]:px-1 @4xl/main:flex" },
				TabsTrigger({ value: "outline" }, "Outline"),
				TabsTrigger({ value: "past-performance" }, "Past Performance ", Badge({ variant: "secondary" }, "3")),
				TabsTrigger({ value: "key-personnel" }, "Key Personnel ", Badge({ variant: "secondary" }, "2")),
				TabsTrigger({ value: "focus-documents" }, "Focus Documents")),
			el("div", { class: "flex items-center gap-2" },
				DropdownMenu(
					DropdownMenuTrigger({ asChild: true }, Button({ variant: "outline", size: "sm" },
						IconLayoutColumns(), el("span", { class: "hidden lg:inline" }, "Customize Columns"), el("span", { class: "lg:hidden" }, "Columns"), IconChevronDown())),
					DropdownMenuContent({ align: "end", class: "w-56" }, HIDEABLE.map((column) => DropdownMenuCheckboxItem({
						class: "capitalize",
						checked: () => visible(column),
						onCheckedChange: (value) => {
							s.hidden = { ...s.hidden, [column]: !value };
						}
					}, column)))),
				Button({ variant: "outline", size: "sm" }, IconPlus(), el("span", { class: "hidden lg:inline" }, "Add Section")))),
		TabsContent({ value: "outline", class: "relative flex flex-col gap-4 overflow-auto px-4 lg:px-6" },
			table,
			el("div", { class: "flex items-center justify-between px-4" },
				el("div", { class: "hidden flex-1 text-sm text-muted-foreground lg:flex" }, () => String(selectedCount()), " of", " ", () => String(s.data.length), " row(s) selected."),
				el("div", { class: "flex w-full items-center gap-8 lg:w-fit" },
					el("div", { class: "hidden items-center gap-2 lg:flex" },
						Label({ for: "rows-per-page", class: "text-sm font-medium" }, "Rows per page"),
						Select({ value: () => `${s.pageSize}`, onValueChange: (value) => {
							s.pageSize = Number(value);
							setPage(s.pageIndex);
						} },
						SelectTrigger({ size: "sm", class: "w-20", id: "rows-per-page" }, SelectValue({ placeholder: () => String(s.pageSize) })),
						SelectContent({ position: "item-aligned", side: "top" }, PAGE_SIZES.map((size) => SelectItem({ value: `${size}` }, String(size)))))),
					el("div", { class: "flex w-fit items-center justify-center text-sm font-medium" }, "Page ", () => String(s.pageIndex + 1), " of", " ", () => String(pageCount())),
					el("div", { class: "ml-auto flex items-center gap-2 lg:ml-0" },
						pager("Go to first page", { class: "hidden h-8 w-8 p-0 lg:flex" }, IconChevronsLeft, () => setPage(0), () => s.pageIndex === 0),
						pager("Go to previous page", { class: "size-8", size: "icon" }, IconChevronLeft, () => setPage(s.pageIndex - 1), () => s.pageIndex === 0),
						pager("Go to next page", { class: "size-8", size: "icon" }, IconChevronRight, () => setPage(s.pageIndex + 1), () => s.pageIndex >= pageCount() - 1),
						pager("Go to last page", { class: "hidden size-8 lg:flex", size: "icon" }, IconChevronsRight, () => setPage(pageCount() - 1), () => s.pageIndex >= pageCount() - 1))))),
		["past-performance", "key-personnel", "focus-documents"].map((value) => TabsContent({ value, class: "flex flex-col px-4 lg:px-6" },
			el("div", { class: "aspect-video w-full flex-1 rounded-lg border border-dashed" }))));
}

const chartData = [{ month: "January", desktop: 186, mobile: 80 }, { month: "February", desktop: 305, mobile: 200 }, { month: "March", desktop: 237, mobile: 120 }, { month: "April", desktop: 73, mobile: 190 }, { month: "May", desktop: 209, mobile: 130 }, { month: "June", desktop: 214, mobile: 140 }];
const chartConfig = {
	desktop: { label: "Desktop", color: "var(--primary)" },
	mobile: { label: "Mobile", color: "var(--primary)" }
};
const TYPES = ["Table of Contents", "Executive Summary", "Technical Approach", "Design", "Capabilities", "Focus Documents", "Narrative", "Cover Page"];

const field = (id, label, control) => el("div", { class: "flex flex-col gap-3" }, Label({ for: id }, label), control);
const select = (id, value, placeholder, options) => Select({ defaultValue: value },
	SelectTrigger({ id, class: "w-full" }, SelectValue({ placeholder })),
	SelectContent(options.map((option) => SelectItem({ value: option }, option))));

/**
 * The header cell: opens a drawer with the row's chart and edit form.
 * @param {{ item: Row }} props
 */
function TableCellViewer({ item }) {
	const isMobile = useIsMobile();
	return Drawer({ direction: isMobile() ? "bottom" : "right" },
		DrawerTrigger({ asChild: true }, Button({ variant: "link", class: "w-fit px-0 text-left text-foreground" }, item.header)),
		DrawerContent(
			DrawerHeader({ class: "gap-1" }, DrawerTitle(item.header), DrawerDescription("Showing total visitors for the last 6 months")),
			el("div", { class: "flex flex-col gap-4 overflow-y-auto px-4 text-sm" },
				isMobile() ? null : [
					ChartContainer({ config: chartConfig },
						AreaChart({ accessibilityLayer: true, data: chartData, margin: { left: 0, right: 10 } },
							CartesianGrid({ vertical: false }),
							XAxis({ dataKey: "month", tickLine: false, axisLine: false, tickMargin: 8, tickFormatter: (value) => value.slice(0, 3), hide: true }),
							ChartTooltip({ cursor: false, content: ChartTooltipContent({ indicator: "dot" }) }),
							Area({ dataKey: "mobile", type: "natural", fill: "var(--color-mobile)", fillOpacity: 0.6, stroke: "var(--color-mobile)", stackId: "a" }),
							Area({ dataKey: "desktop", type: "natural", fill: "var(--color-desktop)", fillOpacity: 0.4, stroke: "var(--color-desktop)", stackId: "a" }))),
					Separator(),
					el("div", { class: "grid gap-2" },
						el("div", { class: "flex gap-2 leading-none font-medium" }, "Trending up by 5.2% this month ", IconTrendingUp({ class: "size-4" })),
						el("div", { class: "text-muted-foreground" }, "Showing total visitors for the last 6 months. This is just some random text to test the layout. It spans multiple lines and should wrap around.")),
					Separator()
				],
				el("form", { class: "flex flex-col gap-4" },
					field("header", "Header", Input({ id: "header", value: item.header })),
					el("div", { class: "grid grid-cols-2 gap-4" },
						field("type", "Type", select("type", item.type, "Select a type", TYPES)),
						field("status", "Status", select("status", item.status, "Select a status", ["Done", "In Progress", "Not Started"]))),
					el("div", { class: "grid grid-cols-2 gap-4" },
						field("target", "Target", Input({ id: "target", value: item.target })),
						field("limit", "Limit", Input({ id: "limit", value: item.limit }))),
					field("reviewer", "Reviewer", select("reviewer", item.reviewer, "Select a reviewer", ["Eddie Lake", "Jamik Tashpulatov", "Emily Whalen"])))),
			DrawerFooter(Button("Submit"), DrawerClose({ asChild: true }, Button({ variant: "outline" }, "Done")))));
}
