// Ported from ReUI's c-data-grid-31 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// A spreadsheet-style grid: cell selection, the built-in flush editor,
// clipboard, fill handle and a row context menu. Rows live in state; every
// write (editor, paste, fill, clear, the in-cell controls) goes through
// updateRows(), so the grid re-renders a changed row from its new object.
import { el, state } from "@nemanjan00/qrp";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, Avatar, AvatarFallback, AvatarImage, Button, Calendar, Card, CardAction, CardFooter, CardHeader, CardTitle, Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxValue, ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuTrigger, Popover, PopoverContent, PopoverTrigger, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, toast } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { DataGrid, DataGridColumnHeader, DataGridContainer, DataGridPagination, DataGridScrollArea, DataGridTable, dataGridFeatures, useDataGridTable } from "@nemanjan00/qrp-shadcdn/reui/data-grid";
import { DataGridCellSelection, buildDataGridClearDetails, getDataGridActiveRegionGrid, serializeDataGridClipboardText } from "@nemanjan00/qrp-shadcdn/reui/data-grid-cell-selection";
import { X } from "lucide";
import { format } from "date-fns";
import { lucideIcon } from "../lib/lucide.js";

const MEMBERS = [
	{ id: "1", name: "Alex Johnson", email: "alex@example.com", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80", initials: "AJ" },
	{ id: "2", name: "Sarah Chen", email: "sarah@example.com", avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80", initials: "SC" },
	{ id: "3", name: "Michael Rodriguez", email: "michael@example.com", avatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80", initials: "MR" },
	{ id: "4", name: "Emma Wilson", email: "emma@example.com", avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80", initials: "EW" },
	{ id: "5", name: "David Kim", email: "david@example.com", avatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80", initials: "DK" },
	{ id: "6", name: "Aron Thompson", email: "lisa@example.com", avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80", initials: "LT" },
	{ id: "7", name: "James Brown", email: "james@example.com", avatar: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80", initials: "JB" },
	{ id: "8", name: "Maria Garcia", email: "maria@example.com", avatar: "https://images.unsplash.com/photo-1620075225255-8c2051b6c015?w=96&h=96&dpr=2&q=80", initials: "MG" },
	{ id: "9", name: "Nick Johnson", email: "nick@example.com", avatar: "https://images.unsplash.com/photo-1485206412256-701ccc5b93ca?w=96&h=96&dpr=2&q=80", initials: "NJ" },
	{ id: "10", name: "Liam Thompson", email: "liam@example.com", avatar: "https://images.unsplash.com/photo-1542595913-85d69b0edbaf?w=96&h=96&dpr=2&q=80", initials: "LT" }
];

const memberById = new Map(MEMBERS.map((member) => [member.id, member]));

const STATUS_OPTIONS = [
	{ value: "active", label: "Active" },
	{ value: "archived", label: "Archived" }
];

const demoData = [
	{ id: "1", sku: "AU-1042", name: "Studio Headphones", team: ["1", "2"], restock: "2026-09-04", stock: 42, price: 189.0, status: "active" },
	{ id: "2", sku: "AU-1077", name: "Desktop Speakers", team: ["3"], restock: "2026-09-12", stock: 18, price: 129.5, status: "active" },
	{ id: "3", sku: "DS-2011", name: "27in 4K Monitor", team: ["2", "4", "5"], restock: "2026-10-01", stock: 7, price: 449.99, status: "active" },
	{ id: "4", sku: "DS-2048", name: "Portable Display", team: [], restock: "", stock: 25, price: 219.0, status: "archived" },
	{ id: "5", sku: "PE-3003", name: "Mechanical Keyboard", team: ["6"], restock: "2026-09-18", stock: 64, price: 139.0, status: "active" },
	{ id: "6", sku: "PE-3017", name: "Wireless Mouse", team: ["7", "8"], restock: "2026-09-25", stock: 120, price: 59.0, status: "active" },
	{ id: "7", sku: "PE-3050", name: "USB Microphone", team: [], restock: "", stock: 33, price: 99.0, status: "archived" }
];

const TOAST_TOP = { position: "top-center" };
const CONTROL_SELECTOR = "button, a, input, select, textarea, [contenteditable], [role=\"combobox\"], [role=\"checkbox\"]";

const StatusBadge = (status) => Badge({ variant: status === "active" ? "success-light" : "primary-light" }, status === "active" ? "Active" : "Archived");

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/**
 * Multi-member assignment on the combobox (Notion's person property): avatar
 * chips that fit the cell, and a member popup filtered by typing.
 */
const TeamCell = (team, onChange) => {
	const value = team.map((id) => memberById.get(id)).filter(Boolean);

	return Combobox({
		multiple: true,
		items: MEMBERS,
		itemToStringValue: (member) => member.name,
		value,
		onValueChange: (next) => onChange(next.map((member) => member.id))
	}, ComboboxChips({
		// The whole strip opens the combobox: two-step in the grid.
		"data-cell-control": "",
		class: "min-h-6! w-full rounded-none! border-0! bg-transparent! p-0! shadow-none! ring-0! outline-hidden!"
	}, ComboboxValue((selected) => [
		...selected.map((member) => ComboboxChip({
			value: member,
			showRemove: false,
			class: "rounded-none! border-0! bg-transparent! p-0!"
		}, Badge({ variant: "outline" },
			Avatar({ class: "size-3.5" },
				AvatarImage({ src: member.avatar, alt: member.name }),
				AvatarFallback({ class: "text-[8px]" }, member.initials)),
			member.name.split(" ")[0],
			Button({
				variant: "ghost",
				size: "icon",
				class: "size-3 hover:bg-transparent",
				"aria-label": `Remove ${member.name}`,
				// The strip opens the popup: the press must not bubble.
				onclick: (event) => {
					event.stopPropagation();
					onChange(team.filter((id) => id !== member.id));
				}
			}, lucideIcon("x", X))))),
		// Zero-footprint until focused, so the row shrinks back with the chips.
		ComboboxChipsInput({
			placeholder: selected.length ? "" : "No assignment",
			class: selected.length
				? "h-6 w-0 min-w-0 flex-none border-0! bg-transparent! p-0! shadow-none! outline-hidden! focus:min-w-16 focus:flex-1"
				: "h-6 min-w-16 border-0! bg-transparent! p-0! shadow-none! outline-hidden!"
		})
	])), ComboboxContent({ align: "start", sideOffset: 8, class: "w-56" },
		ComboboxInput({ placeholder: "Search members", showTrigger: false, class: "m-1" }),
		ComboboxEmpty("No members found."),
		ComboboxList((member) => ComboboxItem({ value: member },
			Avatar({ class: "size-5" },
				AvatarImage({ src: member.avatar, alt: member.name }),
				AvatarFallback({ class: "text-[9px]" }, member.initials)),
			member.name))));
};

/**
 * A date property: the cell is a free-fit trigger showing the value, and a
 * calendar opens in a popover. The open state lives in the cell.
 */
const DateCell = (value, onChange) => {
	const s = state({ open: false });
	const date = value ? new Date(`${value}T00:00:00`) : undefined;

	// TODO(qrp-shadcdn): PopoverContent reads sideOffset/alignOffset once, so
	// the popup can't be re-measured onto the cell's corner at open the way the
	// source does; it uses the source's initial offsets.
	return Popover({
		open: [s, "open"]
	}, PopoverTrigger({ asChild: true }, el("button", {
		type: "button",
		class: "flex min-h-6 w-full cursor-pointer items-center text-start"
	}, date ? format(date, "MMM d, yyyy") : el("span", { class: "text-muted-foreground text-xs" }, "Pick date"))), PopoverContent({
		align: "start",
		side: "bottom",
		sideOffset: 9,
		alignOffset: -12,
		class: "w-auto p-0"
	}, Calendar({
		mode: "single",
		selected: date,
		defaultMonth: date,
		onSelect: (next) => {
			onChange(next ? format(next, "yyyy-MM-dd") : "");
			s.open = false;
		}
	})));
};

/* An always-on select; the arrow shows only while its cell is focused (Notion). */
const StatusCell = (status, onChange) => Select({
	value: status,
	onValueChange: onChange
}, SelectTrigger({
	size: "sm",
	class: "h-6 w-full border-0 bg-transparent px-1 shadow-none [&_svg]:opacity-0 [&_svg]:transition-opacity in-data-[cell-focused]:[&_svg]:opacity-100",
	"aria-label": "Status"
}, SelectValue(StatusBadge(status))), SelectContent({
	position: "popper",
	align: "start",
	sideOffset: 8
}, ...STATUS_OPTIONS.map((option) => SelectItem({ value: option.value }, StatusBadge(option.value)))));

const parseTeam = (raw) => raw.split(",")
	.map((value) => value.trim().toLowerCase())
	.map((needle) => MEMBERS.find((member) => member.name.toLowerCase() === needle || member.email.toLowerCase() === needle))
	.filter(Boolean)
	.map((member) => member.id);

const formatTeam = (value) => (Array.isArray(value)
	? value.map((id) => (memberById.get(String(id)) || {}).name || "").filter(Boolean).join(", ")
	: String(value === null || value === undefined ? "" : value));

const parseDate = (raw) => {
	const trimmed = raw.trim();

	if(!trimmed) {
		return "";
	}

	const parsed = new Date(trimmed);

	return Number.isNaN(parsed.getTime()) ? undefined : format(parsed, "yyyy-MM-dd");
};

const parseStatus = (raw) => {
	const option = STATUS_OPTIONS.find((candidate) => candidate.label.toLowerCase() === raw.trim().toLowerCase() || candidate.value === raw.trim().toLowerCase());

	return option ? option.value : undefined;
};

export default function Pattern() {
	const s = state({
		data: demoData,
		nextId: demoData.length + 1,
		// CRUD marks the grid renders through getRowStatus / getCellStatus.
		rowMeta: {},
		dirtyCells: [],
		pagination: { pageIndex: 0, pageSize: 10 },
		sorting: [],
		columnPinning: { start: [], end: [] },
		contextCell: null,
		confirmDeleteId: null
	});
	// The controller's imperative API (focusCell lands grid and DOM focus together).
	const gridApi = { current: null };
	const setGridApi = (api) => {
		gridApi.current = api;
	};
	const refs = { card: null, contextTrigger: null };

	/* The single write path: editors, paste, fill, cut, Delete and the in-cell controls. */
	const updateRows = (changes) => {
		if(!changes.length) {
			return;
		}

		s.data = s.data.map((row) => {
			const rowChanges = changes.filter((change) => change.rowId === row.id);

			return rowChanges.length ? Object.assign({}, row, ...rowChanges.map((change) => ({ [change.columnId]: change.value }))) : row;
		});
		s.rowMeta = Object.assign({}, s.rowMeta, ...changes.filter((change) => s.rowMeta[change.rowId] !== "new").map((change) => ({ [change.rowId]: "dirty" })));
		s.dirtyCells = [...new Set([...s.dirtyCells, ...changes.map((change) => `${change.rowId}:${change.columnId}`)])];
	};

	const handleCellsChange = (details) => {
		updateRows(details.changes);

		// A paste, fill or edit the parsers refused must not die silently.
		if(details.rejected.length) {
			toast.error(`${plural(details.rejected.length, "value", "values")} could not be applied`, Object.assign({ id: "data-grid-rejected" }, TOAST_TOP));
		}
	};

	/*
	 * Text columns use the built-in editor; the custom-control columns land
	 * here. Enter focuses the cell's own control and clicks it, the exact
	 * toggle a mouse click performs. Type-to-edit never clicks a control.
	 */
	const handleCellEditRequest = (request) => {
		if(request.initialText !== undefined) {
			return;
		}

		const control = ["[data-slot=\"select-trigger\"]", "[data-slot=\"popover-trigger\"]", "input", "button"]
			.map((candidate) => (refs.card ? refs.card.querySelector(`td[data-cell-focused] ${candidate}`) : null))
			.find(Boolean);

		if(!control) {
			return;
		}

		control.focus();
		control.click();

		// The combobox input opens from the keyboard (ArrowDown), not a click.
		if(control instanceof HTMLInputElement) {
			control.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
		}
	};

	const newId = () => {
		const id = `p${s.nextId}`;

		s.nextId += 1;

		return id;
	};

	/* Quick create: an empty row, the grid jumps to its page and focuses it. */
	const handleRowCreate = () => {
		const id = newId();
		const count = s.data.length + 1;

		s.data = [...s.data, { id, sku: `PR-${id.slice(1).padStart(4, "0")}`, name: "", team: [], restock: "", stock: 0, price: 0, status: "active" }];
		s.rowMeta = Object.assign({}, s.rowMeta, { [id]: "new" });
		s.pagination = Object.assign({}, s.pagination, { pageIndex: Math.ceil(count / s.pagination.pageSize) - 1 });

		if(gridApi.current) {
			gridApi.current.focusCell(id, "name");
		}
	};

	const duplicateRow = (rowId) => {
		const index = s.data.findIndex((row) => row.id === rowId);

		if(index === -1) {
			return;
		}

		const source = s.data[index];
		const id = newId();

		s.data = [...s.data.slice(0, index + 1), Object.assign({}, source, { id, name: `${source.name} copy` }), ...s.data.slice(index + 1)];
		s.rowMeta = Object.assign({}, s.rowMeta, { [id]: "new" });

		if(gridApi.current) {
			gridApi.current.focusCell(id, "name");
		}
	};

	const gridViewport = () => (refs.card ? refs.card.querySelector("[data-slot=\"data-grid-table-viewport\"]") : null);

	const writeClipboard = (text) => {
		if(navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard.writeText(text).catch(() => {});
		}
	};

	/* Copies the active region, which the right-click just focused. */
	const copySelection = () => {
		const region = getDataGridActiveRegionGrid(table, gridViewport());

		if(!region) {
			return;
		}

		writeClipboard(serializeDataGridClipboardText(region));
		toast.info(`Copied ${plural(region.reduce((total, line) => total + line.length, 0), "cell", "cells")} to clipboard`, Object.assign({ id: "data-grid-copy" }, TOAST_TOP));
	};

	const clearSelection = () => {
		const details = buildDataGridClearDetails(table, "clear", false, gridViewport());

		if(details) {
			handleCellsChange(details);
		}
	};

	const copyRow = (rowId) => {
		const row = s.data.find((candidate) => candidate.id === rowId);

		if(!row) {
			return;
		}

		writeClipboard([row.name, formatTeam(row.team), row.restock, String(row.stock), row.price.toFixed(2), row.status].join("\t"));
		toast.info("Row copied to clipboard", Object.assign({ id: "data-grid-copy" }, TOAST_TOP));
	};

	const deleteRow = (rowId) => {
		s.data = s.data.filter((row) => row.id !== rowId);
		// The removed row may have been the last page's only row: clamp back.
		s.pagination = Object.assign({}, s.pagination, {
			pageIndex: Math.min(s.pagination.pageIndex, Math.max(0, Math.ceil(s.data.length / s.pagination.pageSize) - 1))
		});
	};

	const columns = [{
		accessorKey: "sku",
		header: "SKU",
		cell: (info) => info.getValue(),
		enableSorting: false,
		size: 90,
		// No cellEdit: copyable but read-only (a paste over it is rejected).
		meta: { cellClassName: "text-muted-foreground font-mono text-xs" }
	}, {
		accessorKey: "name",
		header: ({ column }) => DataGridColumnHeader({ title: "Product", column }),
		cell: (info) => info.getValue(),
		size: 180,
		meta: {
			headerTitle: "Product",
			cellClassName: "font-medium",
			// The built-in flush editor: Enter, F2, typing or double-click.
			cellEdit: { control: "textarea" }
		}
	}, {
		accessorKey: "team",
		header: ({ column }) => DataGridColumnHeader({ title: "Team", column }),
		enableSorting: false,
		cell: ({ row }) => TeamCell(row.original.team, (next) => updateRows([{ rowId: row.id, columnId: "team", value: next }])),
		size: 230,
		minSize: 200,
		meta: {
			headerTitle: "Team",
			autoSize: true,
			// The clipboard carries names; parse maps them (or emails) back.
			cellEdit: { parse: parseTeam, format: formatTeam, clearValue: [] }
		}
	}, {
		accessorKey: "restock",
		header: ({ column }) => DataGridColumnHeader({ title: "Restock", column }),
		cell: ({ row }) => DateCell(row.original.restock, (next) => updateRows([{ rowId: row.id, columnId: "restock", value: next }])),
		size: 140,
		meta: {
			headerTitle: "Restock",
			cellEdit: {
				parse: parseDate,
				format: (value) => (value ? format(new Date(`${String(value)}T00:00:00`), "MMM d, yyyy") : ""),
				clearValue: ""
			}
		}
	}, {
		accessorKey: "stock",
		header: ({ column }) => DataGridColumnHeader({ title: "Stock", column }),
		cell: (info) => String(info.getValue()),
		size: 70,
		meta: {
			headerTitle: "Stock",
			cellClassName: "text-end tabular-nums",
			headerClassName: "justify-end",
			cellEdit: {
				control: "text",
				parse: (raw) => {
					const parsed = Number.parseInt(raw.replace(/[^0-9-]/g, ""), 10);

					return Number.isNaN(parsed) ? undefined : Math.max(0, parsed);
				},
				clearValue: 0
			}
		}
	}, {
		accessorKey: "price",
		header: ({ column }) => DataGridColumnHeader({ title: "Price", column }),
		cell: ({ row }) => row.original.price.toFixed(2),
		size: 80,
		meta: {
			headerTitle: "Price",
			cellClassName: "text-end tabular-nums",
			headerClassName: "justify-end",
			cellEdit: {
				control: "text",
				parse: (raw) => {
					const parsed = Number.parseFloat(raw.replace(/[^0-9.-]/g, ""));

					return Number.isNaN(parsed) ? undefined : parsed;
				},
				format: (value) => (typeof value === "number" ? value.toFixed(2) : String(value === null || value === undefined ? "" : value)),
				clearValue: 0
			}
		}
	}, {
		accessorKey: "status",
		header: ({ column }) => DataGridColumnHeader({ title: "Status", column }),
		cell: ({ row }) => StatusCell(row.original.status, (status) => updateRows([{ rowId: row.id, columnId: "status", value: status }])),
		size: 130,
		meta: {
			headerTitle: "Status",
			cellEdit: {
				parse: parseStatus,
				format: (value) => {
					const option = STATUS_OPTIONS.find((candidate) => candidate.value === value);

					return option ? option.label : String(value === null || value === undefined ? "" : value);
				}
			}
		}
	}];

	const table = useDataGridTable({
		features: dataGridFeatures,
		columns,
		data: () => s.data,
		pageCount: () => Math.ceil(s.data.length / s.pagination.pageSize),
		getRowId: (row) => row.id,
		state: {
			pagination: [s, "pagination"],
			sorting: [s, "sorting"],
			columnPinning: [s, "columnPinning"]
		},
		// Every commit replaces `data`; editing on page 2 must not snap to page 1.
		autoResetPageIndex: false
	});

	/* One updating toast summarizes a multi-cell selection. */
	const onCellSelectionChange = (selection) => {
		const bound = selection.activeBound;

		if(selection.visibleCellCount < 2 || !bound) {
			return;
		}

		toast(`Selected ${bound.maxRowIndex - bound.minRowIndex + 1} x ${bound.maxColumnIndex - bound.minColumnIndex + 1} (${selection.visibleCellCount} cells)`, Object.assign({ id: "data-grid-selection", duration: 1500 }, TOAST_TOP));
	};

	const clearContextRows = () => {
		if(refs.card) {
			refs.card.querySelectorAll("[data-context-open]").forEach((row) => row.removeAttribute("data-context-open"));
		}
	};

	/*
	 * The menu opens only over rows; it records the cell, marks the row and
	 * (spreadsheet standard) focuses the cell unless it sits in the selection.
	 * A control that would swallow the gesture is retargeted at the trigger.
	 */
	const onContextMenuCapture = (event) => {
		if(event.qrpRetargeted) {
			return;
		}

		const target = event.target;
		const cell = target.closest("td[data-col-id]");
		const rowNode = target.closest("tr[data-row-id]");

		if(!rowNode) {
			event.stopPropagation();

			return;
		}

		const rowId = rowNode.getAttribute("data-row-id");
		const columnId = cell ? cell.getAttribute("data-col-id") : null;

		s.contextCell = { rowId, columnId };
		rowNode.setAttribute("data-context-open", "");

		if(columnId && !cell.hasAttribute("data-cell-selected")) {
			table.setFocusedCell(rowId, columnId);
		}

		if(target.closest(CONTROL_SELECTOR)) {
			event.preventDefault();
			event.stopPropagation();

			const retarget = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: event.clientX, clientY: event.clientY });

			retarget.qrpRetargeted = true;
			refs.contextTrigger.dispatchEvent(retarget);
		}
	};

	const contextRowId = () => (s.contextCell ? s.contextCell.rowId : null);
	const confirmDeleteRow = () => s.data.find((row) => row.id === s.confirmDeleteId);

	return DataGrid({
		table,
		recordCount: () => s.data.length,
		onCellsChange: handleCellsChange,
		onCellEditRequest: handleCellEditRequest,
		onCellSelectionChange,
		onCellsCopy: ({ grid, cut }) => {
			toast.info(`${cut ? "Cut" : "Copied"} ${plural(grid.reduce((total, line) => total + line.length, 0), "cell", "cells")} to clipboard`, Object.assign({ id: "data-grid-copy" }, TOAST_TOP));
		},
		getRowStatus: (row) => s.rowMeta[row.id],
		getCellStatus: (row, columnId) => (s.dirtyCells.includes(`${row.id}:${columnId}`) ? "dirty" : undefined),
		tableLayout: {
			dense: true,
			cellSelection: true,
			cellFillHandle: true,
			// The Excel-style solid square inside the selection corner.
			cellFillHandleVariant: "square",
			cellBorder: true,
			columnsResizable: true,
			columnsPinnable: true
		},
		tableClassNames: {
			edgeCell: "first:ps-4 last:pe-4 [&:has(+[data-slot=data-grid-table-fill-body-cell]:last-child)]:pe-4 [&:has(+[data-slot=data-grid-table-fill-head-cell]:last-child)]:pe-4",
			// The row the open context menu references.
			bodyRow: "data-[context-open]:bg-muted/50 data-[context-open]:[&>td[data-pinned]]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--data-grid-surface,var(--card)))]"
		}
	}, () => {
		// Radix's ContextMenuTrigger (no asChild) is a span around the grid.
		const contextTrigger = ContextMenuTrigger({ asChild: true }, el("span", {}, DataGridContainer({ class: "border-y" },
			DataGridScrollArea(DataGridTable()),
			DataGridCellSelection({ setApi: setGridApi }))));

		contextTrigger.addEventListener("contextmenu", onContextMenuCapture, true);
		refs.contextTrigger = contextTrigger;

		const card = Card({ class: "w-full gap-3 py-3.5" },
			CardHeader({ class: "items-center px-3.5" },
				CardTitle("Products"),
				CardAction(Button({ size: "sm", variant: "outline", onclick: handleRowCreate }, "Add row"))),
			ContextMenu({
				onOpenChange: (open) => {
					if(!open) {
						clearContextRows();
						s.contextCell = null;
					}
				}
			}, contextTrigger, ContextMenuContent({ class: "w-44" },
				ContextMenuGroup(
					ContextMenuLabel("Cell"),
					ContextMenuItem({
						onSelect: () => {
							if(s.contextCell && s.contextCell.columnId && gridApi.current) {
								gridApi.current.focusCell(s.contextCell.rowId, s.contextCell.columnId, { edit: true });
							}
						}
					}, "Edit cell"),
					ContextMenuItem({ onSelect: copySelection }, "Copy"),
					ContextMenuItem({ onSelect: clearSelection }, "Clear")),
				ContextMenuSeparator(),
				ContextMenuGroup(
					ContextMenuLabel("Row"),
					ContextMenuItem({ onSelect: () => contextRowId() && duplicateRow(contextRowId()) }, "Duplicate"),
					ContextMenuItem({ onSelect: () => contextRowId() && copyRow(contextRowId()) }, "Copy row"),
					ContextMenuItem({
						class: "text-destructive",
						onSelect: () => {
							s.confirmDeleteId = contextRowId();
						}
					}, "Delete row")))),
			CardFooter({ class: "border-none bg-transparent! px-3.5 py-0" }, DataGridPagination()));

		refs.card = card;

		return card;
	}, () => AlertDialog({
		open: () => Boolean(s.confirmDeleteId),
		onOpenChange: (open) => {
			if(!open) {
				s.confirmDeleteId = null;
			}
		}
	}, AlertDialogContent(
		AlertDialogHeader(
			AlertDialogTitle("Delete this row?"),
			AlertDialogDescription(() => {
				const row = confirmDeleteRow();

				return `${row && row.name ? `"${row.name}" is removed from the grid.` : "The row is removed from the grid."} This cannot be undone.`;
			})),
		AlertDialogFooter(
			AlertDialogCancel("Cancel"),
			AlertDialogAction({
				variant: "destructive",
				onclick: () => {
					if(s.confirmDeleteId) {
						deleteRow(s.confirmDeleteId);
					}

					s.confirmDeleteId = null;
				}
			}, "Delete")))));
}
