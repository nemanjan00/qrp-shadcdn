/**
 * DataGridCellSelection: the spreadsheet controller for a DataGrid under
 * `tableLayout.cellSelection`. Keyboard navigation, clipboard (copy, cut,
 * paste), clear, the built-in flush cell editor and the fill-handle drag.
 * Mount it once inside the grid, next to the table; it renders a hidden
 * anchor and wires the grid's own body viewport (container-focus model).
 * Plus DataGridSelectionBar, the row-selection bulk-action bar.
 *
 * Ported from ReUI (https://reui.io/docs/components/data-grid, MIT,
 * Keenthemes): data-grid/data-grid-cell-selection.tsx. The selection model
 * itself is table-core's cellSelectionFeature; this module is DOM wiring.
 */

import { el, onDispose, when } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, read } from "../utils/index.js";
import { Button } from "../components/button.js";
import { useDataGrid, withDataGrid } from "./data-grid.js";

const ROW_SELECTOR = "tbody tr[data-row-id]";
const FOCUSED_CELL = "td[data-cell-focused]";
const FOCUS_RETRIES = 12;
const FOCUS_RETRY_MS = 32;
const DEFAULT_PAGE_JUMP = 10;

/* Above the sticky pinned cells (z 30), below the sticky header (z-40). */
const GESTURE_OUTLINE_CLASS = "outline-primary pointer-events-none absolute z-[35] outline-1 outline-dashed -outline-offset-1";
const EDITOR_CLASS = "text-foreground bg-background outline-primary absolute z-[35] box-border resize-none outline-1 outline-solid -outline-offset-1";

const cssEscape = (value) => (typeof CSS !== "undefined" && CSS.escape ? CSS.escape(value) : String(value).replace(/["\\]/g, "\\$&"));
const cellQuery = (rowId, columnId) => `tr[data-row-id="${cssEscape(rowId)}"] td[data-col-id="${cssEscape(columnId)}"]`;

/* ------------------------------------------------------------------------- *
 * Clipboard text: pure.
 * ------------------------------------------------------------------------- */

/* Excel and Sheets quote a field holding a delimiter and double its quotes. */
const serializeField = (field) => (/[\t\n\r"]/.test(field) ? `"${field.replace(/"/g, "\"\"")}"` : field);

/**
 * Row-major grid to TSV: CRLF rows, Excel-style quoting.
 *
 * @param {string[][]} grid
 * @returns {string}
 */
export const serializeDataGridClipboardText = (grid) => grid.map((line) => line.map(serializeField).join("\t")).join("\r\n");

/**
 * TSV to a row-major grid. A stateful scan, not a split: a quoted field may
 * hold tabs, quotes and newlines (Excel's multi-line cell).
 *
 * @param {string} text
 * @returns {string[][]}
 */
export const parseDataGridClipboardText = (text) => {
	const scan = { rows: [], row: [], field: "", quoted: false, index: 0 };
	const endField = () => {
		scan.row.push(scan.field);
		scan.field = "";
	};

	while(scan.index < text.length) {
		const ch = text[scan.index];

		if(scan.quoted) {
			if(ch === "\"" && text[scan.index + 1] === "\"") {
				scan.field += "\"";
				scan.index += 2;
			} else if(ch === "\"") {
				scan.quoted = false;
				scan.index += 1;
			} else {
				scan.field += ch;
				scan.index += 1;
			}
		} else if(ch === "\"" && scan.field === "") {
			scan.quoted = true;
			scan.index += 1;
		} else if(ch === "\t") {
			endField();
			scan.index += 1;
		} else if(ch === "\r" || ch === "\n") {
			if(ch === "\r" && text[scan.index + 1] === "\n") {
				scan.index += 1;
			}

			endField();
			scan.rows.push(scan.row);
			scan.row = [];
			scan.index += 1;
		} else {
			scan.field += ch;
			scan.index += 1;
		}
	}

	endField();
	scan.rows.push(scan.row);

	// Excel ends the payload with one newline: not a data row.
	const last = scan.rows[scan.rows.length - 1];

	if(scan.rows.length > 1 && last.length === 1 && last[0] === "") {
		scan.rows.pop();
	}

	return scan.rows;
};

/**
 * Repeats a block cyclically to fill rowCount x columnCount.
 *
 * @param {string[][]} block
 * @param {number} rowCount
 * @param {number} columnCount
 * @returns {string[][]}
 */
export const tileDataGridClipboardBlock = (block, rowCount, columnCount) => Array.from({ length: rowCount }, (_, r) => {
	const source = block[r % block.length] || [];

	return Array.from({ length: columnCount }, (__, c) => {
		const value = source[c % (source.length || 1)];

		return value === undefined ? "" : value;
	});
});

const escapeHtml = (value) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* The text/html flavor keeps type fidelity in Excel or Sheets; a newline in a field becomes <br>. */
const renderClipboardHtml = (grid) => `<table><tbody>${grid.map((line) => `<tr>${line.map((field) => `<td>${escapeHtml(field).replace(/\r\n|\r|\n/g, "<br>")}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

/* ------------------------------------------------------------------------- *
 * Selection geometry, in the feature's own index space.
 * ------------------------------------------------------------------------- */

/* Columns in render order: the [start, center, end] space the bounds use. */
const displayColumns = (table) => [
	...table.getStartVisibleLeafColumns(),
	...table.getCenterVisibleLeafColumns(),
	...table.getEndVisibleLeafColumns()
];

const isSelectable = (column) => column.columnDef.enableCellSelection !== false;

/**
 * The column's `meta.cellEdit` when it may be written (for `row`, when
 * `editable` is a function), else null.
 */
const writableCellEdit = (column, row) => {
	const cellEdit = (column.columnDef.meta || {}).cellEdit;

	if(!cellEdit || cellEdit.editable === false) {
		return null;
	}

	if(typeof cellEdit.editable === "function" && row !== undefined && !cellEdit.editable(row)) {
		return null;
	}

	return cellEdit;
};

/**
 * Ids of the rows the view can show: the page slice plus rows the DOM
 * renders outside it (pinned rows). Null when nothing can be off-page.
 */
const renderedRowIds = (table, viewport) => {
	if(!viewport || table.getRowModel().rows.length === table.getRowsInDisplayOrder().length) {
		return null;
	}

	return new Set([
		...table.getRowModel().rows.map((row) => row.id),
		...Array.from(viewport.querySelectorAll(ROW_SELECTOR)).map((row) => row.getAttribute("data-row-id")).filter(Boolean)
	]);
};

const isShown = (rendered, row) => Boolean(row) && (!rendered || rendered.has(row.id));

const range = (from, to) => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, index) => from + index));

/**
 * Cells of the selection the view can show (what is painted and what a batch
 * touches); the feature's getSelectedCellCount also counts off-page rows.
 *
 * @param {object} table
 * @param {HTMLElement|null} viewport
 * @returns {number}
 */
export const getDataGridVisibleSelectedCellCount = (table, viewport) => {
	const rows = table.getRowsInDisplayOrder();
	const columns = displayColumns(table);
	const rendered = renderedRowIds(table, viewport);

	return table.getCellSelectionBounds().reduce((total, bound) => {
		const rowCount = range(bound.minRowIndex, bound.maxRowIndex).filter((r) => isShown(rendered, rows[r])).length;
		const columnCount = range(bound.minColumnIndex, bound.maxColumnIndex).filter((c) => columns[c] && isSelectable(columns[c])).length;

		return total + rowCount * columnCount;
	}, 0);
};

/**
 * The ACTIVE (newest) region's bound: the one holding the focused cell, else
 * the geometric last.
 */
const activeBound = (table) => {
	const bounds = table.getCellSelectionBounds();

	if(!bounds.length) {
		return null;
	}

	const focused = table.getFocusedCell();

	if(focused) {
		const rowIndex = focused.row.getDisplayIndex();
		const columnIndex = displayColumns(table).findIndex((column) => column.id === focused.column.id);
		const containing = bounds.find((bound) => rowIndex >= bound.minRowIndex && rowIndex <= bound.maxRowIndex &&
			columnIndex >= bound.minColumnIndex && columnIndex <= bound.maxColumnIndex);

		if(containing) {
			return containing;
		}
	}

	return bounds[bounds.length - 1];
};

/**
 * The cell one visual step away: selectable columns horizontally, RENDERED
 * rows vertically. "edge" at the grid boundary; null when unresolvable here
 * (the caller then uses the feature's move).
 */
const stepTarget = (table, viewport, from, direction) => {
	if(direction === "left" || direction === "right") {
		const selectable = displayColumns(table).filter(isSelectable);
		const index = selectable.findIndex((column) => column.id === from.columnId);

		if(index === -1) {
			return null;
		}

		const next = selectable[index + (direction === "right" ? 1 : -1)];

		return next ? { rowId: from.rowId, columnId: next.id } : "edge";
	}

	const ids = Array.from(viewport.querySelectorAll(ROW_SELECTOR)).map((row) => row.getAttribute("data-row-id"));
	const index = ids.indexOf(from.rowId);

	if(index === -1) {
		return null;
	}

	const nextId = ids[index + (direction === "down" ? 1 : -1)];

	return nextId ? { rowId: nextId, columnId: from.columnId } : "edge";
};

/* The active range's moving corner: focus stays the anchor, so it is the bound's opposite corner. */
const activeCorner = (table) => {
	const focused = table.getFocusedCell();
	const bound = focused ? activeBound(table) : null;

	if(!bound) {
		return null;
	}

	const rows = table.getRowsInDisplayOrder();
	const columns = displayColumns(table);
	const rowIndex = focused.row.getDisplayIndex();
	const columnIndex = columns.findIndex((column) => column.id === focused.column.id);
	const row = rows[rowIndex === bound.minRowIndex ? bound.maxRowIndex : bound.minRowIndex];
	const column = columns[columnIndex === bound.minColumnIndex ? bound.maxColumnIndex : bound.minColumnIndex];

	return { rowId: row ? row.id : focused.row.id, columnId: column ? column.id : focused.column.id };
};

const boundKey = (table) => {
	const bounds = table.getCellSelectionBounds();
	const bound = bounds[bounds.length - 1];

	return bound ? `${bounds.length}:${bound.minRowIndex}-${bound.maxRowIndex}:${bound.minColumnIndex}-${bound.maxColumnIndex}` : "none";
};

/**
 * Shift+Arrow: the feature grows the range from its active corner; when it
 * can't resolve the step (pinned rows), step the corner in visual space.
 * Returns the corner the view should follow.
 */
const extendSelection = (table, viewport, direction) => {
	const before = boundKey(table);

	table.extendCellSelection(direction);

	if(boundKey(table) !== before) {
		return activeCorner(table);
	}

	const focused = table.getFocusedCell();

	if(!focused) {
		return null;
	}

	const corner = activeCorner(table) || { rowId: focused.row.id, columnId: focused.column.id };
	const target = stepTarget(table, viewport, corner, direction);

	if(!target || target === "edge") {
		return null;
	}

	table.selectCellRange({
		anchorRowId: focused.row.id,
		anchorColumnId: focused.column.id,
		focusRowId: target.rowId,
		focusColumnId: target.columnId
	}, { mode: "replace" });

	return target;
};

const formatValue = (column, value, original) => {
	const format = ((column.columnDef.meta || {}).cellEdit || {}).format;

	if(format) {
		return format(value, original);
	}

	return value === null || value === undefined ? "" : String(value);
};

/**
 * The active region as formatted strings, row-major. Opted-out columns are
 * compacted away and rows the view can't show are skipped. Null when nothing
 * is selected.
 *
 * @param {object} table
 * @param {HTMLElement|null} [viewport]
 * @returns {string[][]|null}
 */
export const getDataGridActiveRegionGrid = (table, viewport) => {
	const bound = activeBound(table);

	if(!bound) {
		return null;
	}

	const rows = table.getRowsInDisplayOrder();
	const columns = displayColumns(table);
	const rendered = renderedRowIds(table, viewport);
	const grid = range(bound.minRowIndex, bound.maxRowIndex).map((r) => rows[r]).filter((row) => isShown(rendered, row)).map((row) => {
		const cells = row.getAllCellsByColumnId();

		return range(bound.minColumnIndex, bound.maxColumnIndex).map((c) => columns[c]).filter((column) => column && isSelectable(column))
			.map((column) => formatValue(column, cells[column.id] ? cells[column.id].getValue() : undefined, row.original));
	});

	return grid.length ? grid : null;
};

/**
 * A clear/cut batch over the selection's writable cells (read-only cells are
 * skipped silently). Null when nothing clears.
 *
 * @param {object} table
 * @param {"clear"|"cut"} source
 * @param {boolean} activeRegionOnly
 * @param {HTMLElement|null} [viewport]
 * @returns {object|null} `{ source, changes, rejected }`
 */
export const buildDataGridClearDetails = (table, source, activeRegionOnly, viewport) => {
	const active = activeBound(table);
	const bounds = activeRegionOnly ? (active ? [active] : []) : table.getCellSelectionBounds();
	const rows = table.getRowsInDisplayOrder();
	const columns = displayColumns(table);
	const rendered = renderedRowIds(table, viewport);

	const changes = bounds.flatMap((bound) => range(bound.minRowIndex, bound.maxRowIndex).map((r) => rows[r]).filter((row) => isShown(rendered, row)).flatMap((row) => {
		const cells = row.getAllCellsByColumnId();

		return range(bound.minColumnIndex, bound.maxColumnIndex).map((c) => columns[c]).filter((column) => column && isSelectable(column)).flatMap((column) => {
			const cellEdit = writableCellEdit(column, row.original);

			if(!cellEdit) {
				return [];
			}

			return [{
				rowId: row.id,
				columnId: column.id,
				row: row.original,
				previousValue: cells[column.id] ? cells[column.id].getValue() : undefined,
				value: cellEdit.clearValue === undefined ? null : cellEdit.clearValue
			}];
		});
	}));

	return changes.length ? { source, changes, rejected: [] } : null;
};

/* One write: a parse rejection or a change. */
const writeOf = (row, column, cells, raw) => {
	const cellEdit = writableCellEdit(column, row.original);

	if(!cellEdit) {
		return { rejected: { rowId: row.id, columnId: column.id, raw, reason: "readonly" } };
	}

	const value = cellEdit.parse ? cellEdit.parse(raw, row.original) : raw;

	if(value === undefined) {
		return { rejected: { rowId: row.id, columnId: column.id, raw, reason: "invalid" } };
	}

	return { change: { rowId: row.id, columnId: column.id, row: row.original, previousValue: cells[column.id] ? cells[column.id].getValue() : undefined, value } };
};

/**
 * A parsed clipboard block as a paste batch, Excel semantics: a 1x1 block
 * fills the region; a block tiles when the region is an exact multiple of
 * it; otherwise it pastes once from the region's top-left, clamped.
 *
 * @param {object} table
 * @param {string[][]} block
 * @param {HTMLElement|null} [viewport]
 * @returns {{ details: object, target: object }|null}
 */
export const buildDataGridPasteDetails = (table, block, viewport) => {
	const bound = block.length ? activeBound(table) : null;

	if(!bound) {
		return null;
	}

	const rows = table.getRowsInDisplayOrder();
	const columns = displayColumns(table);
	const rendered = renderedRowIds(table, viewport);
	// Copy compacts opt-out columns away, so paste maps over the same space.
	const targetColumns = range(bound.minColumnIndex, columns.length - 1).filter((c) => isSelectable(columns[c])).map((c) => ({ column: columns[c], displayIndex: c }));
	const regionColumns = targetColumns.filter((entry) => entry.displayIndex <= bound.maxColumnIndex).length;

	if(!regionColumns) {
		return null;
	}

	const blockRows = block.length;
	const blockColumns = block.reduce((max, line) => Math.max(max, line.length), 1);
	const regionRows = bound.maxRowIndex - bound.minRowIndex + 1;
	const fillsRegion = (blockRows === 1 && blockColumns === 1) || (regionRows % blockRows === 0 && regionColumns % blockColumns === 0);
	const rowCount = fillsRegion ? regionRows : blockRows;
	const columnCount = fillsRegion ? regionColumns : blockColumns;
	const tiled = tileDataGridClipboardBlock(block, rowCount, columnCount);
	const startRowIndex = bound.minRowIndex;
	const targetRows = range(startRowIndex, rows.length - 1).filter((r) => isShown(rendered, rows[r])).slice(0, rowCount).map((r) => ({ row: rows[r], displayIndex: r }));

	const writes = targetRows.flatMap((target, r) => {
		const cells = target.row.getAllCellsByColumnId();

		return targetColumns.slice(0, columnCount).map((entry, c) => writeOf(target.row, entry.column, cells, (tiled[r] || [])[c] || ""));
	});
	const changes = writes.filter((write) => write.change).map((write) => write.change);
	const rejected = writes.filter((write) => write.rejected).map((write) => write.rejected);

	if(!changes.length && !rejected.length) {
		return null;
	}

	const lastTarget = targetColumns[Math.min(columnCount, targetColumns.length) - 1];

	return {
		details: { source: "paste", changes, rejected },
		target: {
			startRowIndex,
			endRowIndex: targetRows.length ? targetRows[targetRows.length - 1].displayIndex : startRowIndex,
			rowCount: targetRows.length,
			startColumnIndex: targetColumns[0].displayIndex,
			endColumnIndex: lastTarget.displayIndex
		}
	};
};

/**
 * The inverse batch (undo): value and previousValue swapped, rejections
 * dropped.
 *
 * @param {object} details
 * @returns {object}
 */
export const invertDataGridCellsChange = (details) => ({
	source: details.source,
	changes: details.changes.map((change) => Object.assign({}, change, { value: change.previousValue, previousValue: change.value })),
	rejected: []
});

const selectRegion = (table, target) => {
	const rows = table.getRowsInDisplayOrder();
	const columns = displayColumns(table);
	const anchorRow = rows[target.startRowIndex];
	const anchorColumn = columns[target.startColumnIndex];
	const focusRow = rows[Math.min(target.endRowIndex, rows.length - 1)];
	const focusColumn = columns[target.endColumnIndex];

	if(anchorRow && anchorColumn && focusRow && focusColumn) {
		table.selectCellRange({
			anchorRowId: anchorRow.id,
			anchorColumnId: anchorColumn.id,
			focusRowId: focusRow.id,
			focusColumnId: focusColumn.id
		}, { mode: "replace" });
	}
};

/* ------------------------------------------------------------------------- *
 * Fill handle drag session.
 * ------------------------------------------------------------------------- */

/**
 * A document-level drag from the fill handle: the preview is written as
 * `data-cell-fill-target` attributes plus one dashed outline around source
 * and extension; release fills down or right (dominant axis) by repeating
 * the source region. Escape cancels.
 */
const startFillSession = (table, viewport, onCellsChange) => {
	const bound = table.getCellSelectionBounds().length > 1 ? null : activeBound(table);

	if(!bound) {
		return;
	}

	const rows = table.getRowsInDisplayOrder();
	const columns = displayColumns(table);
	const domRowIds = new Set(Array.from(viewport.querySelectorAll(ROW_SELECTOR)).map((row) => row.getAttribute("data-row-id")));
	const visibleRows = rows.map((row, displayIndex) => ({ row, displayIndex })).filter((entry) => domRowIds.has(entry.row.id));
	const visibleIndexById = new Map(visibleRows.map((entry, index) => [entry.row.id, index]));
	const sourceRows = visibleRows.filter((entry) => entry.displayIndex >= bound.minRowIndex && entry.displayIndex <= bound.maxRowIndex);

	if(!sourceRows.length) {
		return;
	}

	const sourceEnd = visibleIndexById.get(sourceRows[sourceRows.length - 1].row.id);
	const columnIndexById = new Map(columns.map((column, index) => [column.id, index]));
	const fillable = (column) => isSelectable(column) && Boolean(writableCellEdit(column));
	const session = { extension: null, previewCells: [] };
	const doc = viewport.ownerDocument;
	const outline = el("div", { "data-slot": "data-grid-cell-fill-preview", class: GESTURE_OUTLINE_CLASS, style: "display: none;" });

	viewport.appendChild(outline);
	viewport.setAttribute("data-cell-filling", "");

	const corner = (rowId, column) => (column ? viewport.querySelector(cellQuery(rowId, column.id)) : null);

	const positionOutline = () => {
		const first = corner(sourceRows[0].row.id, columns[bound.minColumnIndex]);
		const lastSource = corner(sourceRows[sourceRows.length - 1].row.id, columns[bound.maxColumnIndex]);
		const far = session.previewCells.length ? session.previewCells[session.previewCells.length - 1] : lastSource;

		if(!first || !far) {
			outline.style.display = "none";

			return;
		}

		const firstRect = first.getBoundingClientRect();
		const farRect = far.getBoundingClientRect();
		const viewportRect = viewport.getBoundingClientRect();
		const left = Math.min(firstRect.left, farRect.left);
		const top = Math.min(firstRect.top, farRect.top);

		Object.assign(outline.style, {
			display: "block",
			left: `${left - viewportRect.left + viewport.scrollLeft}px`,
			top: `${top - viewportRect.top + viewport.scrollTop}px`,
			width: `${Math.max(firstRect.right, farRect.right) - left}px`,
			height: `${Math.max(firstRect.bottom, farRect.bottom) - top}px`
		});
	};

	const clearPreview = () => {
		session.previewCells.forEach((cell) => cell.removeAttribute("data-cell-fill-target"));
		session.previewCells = [];
		positionOutline();
	};

	const targetsOf = () => {
		const extension = session.extension;

		if(!extension) {
			return null;
		}

		const entries = columns.map((column, displayIndex) => ({ column, displayIndex }));

		if(extension.axis === "row") {
			return {
				rowEntries: visibleRows.slice(sourceEnd + 1, sourceEnd + 1 + extension.count),
				columnEntries: entries.slice(bound.minColumnIndex, bound.maxColumnIndex + 1).filter((entry) => fillable(entry.column))
			};
		}

		return {
			rowEntries: sourceRows,
			columnEntries: entries.slice(bound.maxColumnIndex + 1, bound.maxColumnIndex + 1 + extension.count).filter((entry) => fillable(entry.column))
		};
	};

	const applyPreview = () => {
		clearPreview();

		const targets = targetsOf();

		if(targets) {
			targets.rowEntries.forEach(({ row }) => targets.columnEntries.forEach(({ column }) => {
				const cell = writableCellEdit(column, row.original) ? viewport.querySelector(cellQuery(row.id, column.id)) : null;

				if(cell) {
					cell.setAttribute("data-cell-fill-target", "true");
					session.previewCells.push(cell);
				}
			}));
		}

		positionOutline();
	};

	const handleMove = (event) => {
		const hit = doc.elementFromPoint(event.clientX, event.clientY);
		const cell = hit && hit.closest ? hit.closest("td[data-col-id]") : null;
		const rowNode = cell ? cell.closest("tr[data-row-id]") : null;

		if(!cell || !rowNode || !viewport.contains(cell)) {
			return;
		}

		const rowIndex = visibleIndexById.get(rowNode.getAttribute("data-row-id"));
		const columnIndex = columnIndexById.get(cell.getAttribute("data-col-id"));

		if(rowIndex === undefined || columnIndex === undefined) {
			return;
		}

		const rowsDelta = Math.max(0, rowIndex - sourceEnd);
		const columnsDelta = Math.max(0, columnIndex - bound.maxColumnIndex);
		const next = rowsDelta === 0 && columnsDelta === 0
			? null
			: (rowsDelta >= columnsDelta ? { axis: "row", count: rowsDelta } : { axis: "column", count: columnsDelta });
		const current = session.extension;

		if((next && next.axis) === (current && current.axis) && (next && next.count) === (current && current.count)) {
			return;
		}

		session.extension = next;
		applyPreview();
	};

	const fillChanges = (targets) => {
		if(session.extension.axis === "row") {
			return { changes: targets.rowEntries.flatMap((target, offset) => {
				const sourceCells = sourceRows[offset % sourceRows.length].row.getAllCellsByColumnId();
				const targetCells = target.row.getAllCellsByColumnId();

				return targets.columnEntries.filter(({ column }) => writableCellEdit(column, target.row.original)).map(({ column }) => ({
					rowId: target.row.id,
					columnId: column.id,
					row: target.row.original,
					previousValue: targetCells[column.id] ? targetCells[column.id].getValue() : undefined,
					value: sourceCells[column.id] ? sourceCells[column.id].getValue() : undefined
				}));
			}), rejected: [] };
		}

		const regionColumns = bound.maxColumnIndex - bound.minColumnIndex + 1;
		const writes = targets.rowEntries.flatMap(({ row }) => {
			const cells = row.getAllCellsByColumnId();

			return targets.columnEntries.flatMap(({ column: targetColumn, displayIndex }) => {
				const sourceColumn = columns[bound.minColumnIndex + ((displayIndex - (bound.maxColumnIndex + 1)) % regionColumns)];
				const targetEdit = sourceColumn ? writableCellEdit(targetColumn, row.original) : null;

				if(!targetEdit) {
					return [];
				}

				const sourceValue = cells[sourceColumn.id] ? cells[sourceColumn.id].getValue() : undefined;
				const previousValue = cells[targetColumn.id] ? cells[targetColumn.id].getValue() : undefined;

				// Crossing columns crosses types: round-trip format -> parse, as a paste would.
				if(targetColumn.id === sourceColumn.id || !targetEdit.parse) {
					return [{ change: { rowId: row.id, columnId: targetColumn.id, row: row.original, previousValue, value: sourceValue } }];
				}

				const raw = formatValue(sourceColumn, sourceValue, row.original);
				const parsed = targetEdit.parse(raw, row.original);

				if(parsed === undefined) {
					return [{ rejected: { rowId: row.id, columnId: targetColumn.id, raw, reason: "invalid" } }];
				}

				return [{ change: { rowId: row.id, columnId: targetColumn.id, row: row.original, previousValue, value: parsed } }];
			});
		});

		return {
			changes: writes.filter((write) => write.change).map((write) => write.change),
			rejected: writes.filter((write) => write.rejected).map((write) => write.rejected)
		};
	};

	const finish = (commit) => {
		doc.removeEventListener("mousemove", handleMove);
		doc.removeEventListener("mouseup", handleUp);
		doc.removeEventListener("keydown", handleKey, true);
		clearPreview();
		outline.remove();
		viewport.removeAttribute("data-cell-filling");

		const targets = commit && session.extension && onCellsChange ? targetsOf() : null;

		if(!targets || !targets.rowEntries.length) {
			return;
		}

		const batch = fillChanges(targets);

		if(batch.changes.length || batch.rejected.length) {
			onCellsChange({ source: "fill", changes: batch.changes, rejected: batch.rejected });
		}

		// Excel's post-fill shape: the selection covers source plus fill.
		selectRegion(table, {
			startRowIndex: bound.minRowIndex,
			endRowIndex: session.extension.axis === "row" ? targets.rowEntries[targets.rowEntries.length - 1].displayIndex : bound.maxRowIndex,
			startColumnIndex: bound.minColumnIndex,
			endColumnIndex: bound.maxColumnIndex + (session.extension.axis === "column" ? session.extension.count : 0)
		});
	};

	const handleUp = () => finish(true);
	// Capture, so the cancel never reaches the grid's own Escape.
	const handleKey = (event) => {
		if(event.key === "Escape") {
			event.stopPropagation();
			finish(false);
		}
	};

	doc.addEventListener("mousemove", handleMove);
	doc.addEventListener("mouseup", handleUp);
	doc.addEventListener("keydown", handleKey, true);
};

/* ------------------------------------------------------------------------- *
 * Controller.
 * ------------------------------------------------------------------------- */

/* Fields and data-cell-interactive widgets keep their keys and clipboard. */
const isEditableTarget = (target) => target instanceof Element &&
	target.closest("input, textarea, select, [contenteditable], [data-cell-interactive]") !== null;

/* Keys also belong to a focused in-cell button, link or checkbox. */
const isInteractiveKeyTarget = (target) => isEditableTarget(target) ||
	(target instanceof Element && target.closest("button, a, [role=\"checkbox\"]") !== null);

/* Runs `fn` once `node` is in the document (it is built detached). */
/* Hands the API to setApi and/or apiRef; a null only clears what is ours. */
const publishApi = (own, api, previous) => {
	if(own.setApi) {
		own.setApi(api);
	}

	if(own.apiRef && (api || own.apiRef.current === previous)) {
		own.apiRef.current = api;
	}
};

const onConnected = (node, fn) => {
	const pending = { frame: 0, done: false };
	const check = () => {
		if(pending.done) {
			return;
		}

		if(node.isConnected) {
			pending.done = true;
			fn();

			return;
		}

		pending.frame = requestAnimationFrame(check);
	};

	queueMicrotask(check);
	onDispose(() => {
		pending.done = true;
		cancelAnimationFrame(pending.frame);
	});
};

const scrollIntoViewNearest = (cell) => {
	if(cell && typeof cell.scrollIntoView === "function") {
		cell.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
	}
};

/* The editor sits flush over the focused cell with the cell's own font, alignment and padding. */
const measureEditorStyle = (viewport) => {
	const cell = viewport.querySelector(FOCUSED_CELL);

	if(!cell) {
		return null;
	}

	const cellRect = cell.getBoundingClientRect();
	const viewportRect = viewport.getBoundingClientRect();
	const cellStyle = getComputedStyle(cell);
	const lineHeight = Number.parseFloat(cellStyle.lineHeight) || Number.parseFloat(cellStyle.fontSize) * 1.5 || 20;
	const blockPadding = Math.max(Number.parseFloat(cellStyle.paddingTop) || 0, (cellRect.height - lineHeight) / 2);

	return {
		left: `${cellRect.left - viewportRect.left + viewport.scrollLeft}px`,
		top: `${cellRect.top - viewportRect.top + viewport.scrollTop}px`,
		width: `${cellRect.width}px`,
		minHeight: `${cellRect.height}px`,
		font: cellStyle.font || "",
		fontFamily: cellStyle.fontFamily,
		fontSize: cellStyle.fontSize,
		fontWeight: cellStyle.fontWeight,
		fontStyle: cellStyle.fontStyle,
		lineHeight: cellStyle.lineHeight,
		letterSpacing: cellStyle.letterSpacing,
		textAlign: cellStyle.textAlign,
		paddingLeft: cellStyle.paddingLeft,
		paddingRight: cellStyle.paddingRight,
		paddingTop: `${blockPadding}px`,
		paddingBottom: `${blockPadding}px`
	};
};

/**
 * The built-in free-text editor, portaled into the body viewport over the
 * focused cell. `onFinish(commit, value, advance, refocus)` runs once.
 */
const openCellEditor = (viewport, session, enterAdvance, onFinish) => {
	const style = measureEditorStyle(viewport);

	if(!style) {
		onFinish(false);

		return () => {};
	}

	const textarea = session.control === "textarea";
	const status = { finished: false };
	const finish = (commit, advance, refocus) => {
		if(status.finished) {
			return;
		}

		status.finished = true;
		observer.disconnect();
		editor.remove();
		onFinish(commit, editor.value, advance || null, refocus !== false);
	};

	const editor = el(textarea ? "textarea" : "input", {
		"data-slot": "data-grid-cell-editor",
		"aria-label": session.label,
		rows: textarea ? "1" : null,
		class: cn(EDITOR_CLASS, textarea && "field-sizing-content overflow-hidden"),
		onkeydown: (event) => {
			if(event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				finish(false);
			} else if(event.key === "Tab") {
				event.preventDefault();
				finish(true, event.shiftKey ? "left" : "right");
			} else if(event.key === "Enter" && !(textarea && (event.shiftKey || event.altKey))) {
				event.preventDefault();
				finish(true, enterAdvance ? (event.shiftKey ? "up" : "down") : null);
			}
		},
		// A blur close must not pull focus back: the user clicked elsewhere.
		onblur: () => finish(true, null, false)
	});

	Object.assign(editor.style, style);
	editor.value = session.initialValue;
	viewport.appendChild(editor);
	// The caret goes at the end of the value (Excel's F2).
	editor.setSelectionRange(editor.value.length, editor.value.length);
	editor.focus();

	// Rows changing under the editor make its position a lie: cancel.
	const body = viewport.querySelector("tbody");
	const observer = new MutationObserver(() => finish(false, null, true));

	if(body) {
		observer.observe(body, { childList: true, subtree: true });
	}

	return () => finish(false, null, false);
};

/**
 * `DataGridCellSelection({ setApi?, clipboard = true, keyboard = true })`:
 * the headless spreadsheet controller. `setApi(api)` is called once the grid
 * is mounted (and with `null` when it is disposed), as Carousel's is, with
 * `{ focusCell(rowId, columnId, { edit }), clearSelection(), scrollToCell(rowId, columnId) }`.
 * `apiRef` (ReUI's `{ current }` object) is accepted as an alias.
 *
 * Arrows (Ctrl/Cmd: edge jumps; Shift: extend), Home/End, PageUp/PageDown,
 * Enter and F2 (edit), type-to-edit, Tab, Ctrl/Cmd+A, Ctrl/Cmd+C/X, paste,
 * Delete/Backspace, Escape; double-click edits; the fill handle drags.
 *
 * @param {object} [props]
 * @param {Function} [props.setApi] (api|null) => void
 * @param {{ current: object|null }} [props.apiRef] alias of setApi
 * @param {boolean} [props.clipboard]
 * @param {boolean} [props.keyboard]
 * @returns {HTMLElement}
 */
export const DataGridCellSelection = (...args) => {
	const { props } = parseArgs(args);
	const [own] = pick(props, ["setApi", "apiRef", "clipboard", "keyboard"]);
	const keyboard = own.keyboard !== false;
	const clipboard = own.clipboard !== false;
	const grid = useDataGrid();
	const table = grid.table;
	const layout = grid.props.tableLayout || {};
	const anchor = el("span", { hidden: true, "data-slot": "data-grid-cell-selection" });

	if(!layout.cellSelection || !table.atoms.cellSelection) {
		return anchor;
	}

	const gridProps = grid.props;
	const rangeEnabled = () => layout.cellSelectionMode !== "single";
	const timers = { focusRetry: 0 };
	const editing = { close: null };

	onConnected(anchor, () => {
		const root = anchor.closest("[data-slot=data-grid]") || anchor.parentElement;
		const viewports = root ? Array.from(root.querySelectorAll("[data-slot=data-grid-table-viewport]")) : [];
		// Split header/body grids render two viewports; the body one owns focus.
		const viewport = viewports.find((node) => node.querySelector("[data-slot=data-grid-table-body]")) || viewports[0];

		if(!viewport) {
			return;
		}

		const doc = viewport.ownerDocument;
		// The table carries role="grid": DOM focus and aria-activedescendant go on it.
		const focusTarget = viewport.querySelector("table[data-slot=data-grid-table]") || viewport;

		const syncActiveDescendant = () => {
			const cell = viewport.querySelector(FOCUSED_CELL);

			if(cell && cell.id) {
				focusTarget.setAttribute("aria-activedescendant", cell.id);
			} else {
				focusTarget.removeAttribute("aria-activedescendant");
			}
		};

		const scrollFocusedIntoView = (targetRowIndex, rowCount, explicitCell) => {
			const queryCell = () => (explicitCell ? viewport.querySelector(cellQuery(explicitCell.rowId, explicitCell.columnId)) : viewport.querySelector(FOCUSED_CELL));

			requestAnimationFrame(() => {
				const cell = queryCell();

				syncActiveDescendant();

				if(cell || targetRowIndex === undefined || !rowCount) {
					scrollIntoViewNearest(cell);

					return;
				}

				// Virtualized: estimate the offset, let the rows mount, then settle.
				const scroller = scrollerOf(viewport);

				if(scroller) {
					scroller.scrollTop = ((targetRowIndex + 0.5) / rowCount) * scroller.scrollHeight - scroller.clientHeight / 2;
					requestAnimationFrame(() => {
						scrollIntoViewNearest(queryCell());
						syncActiveDescendant();
					});
				}
			});
		};

		/* Closing an editor: optionally advance, and hand focus back to the grid. */
		const closeEditor = (advance, refocus) => {
			editing.close = null;
			viewport.removeAttribute("data-cell-editing");

			if(advance) {
				const focused = table.getFocusedCell();
				const target = focused ? stepTarget(table, viewport, { rowId: focused.row.id, columnId: focused.column.id }, advance) : null;

				if(target && target !== "edge") {
					table.setFocusedCell(target.rowId, target.columnId);
				} else if(!target) {
					table.moveCellSelection(advance);
				}
			}

			if(refocus) {
				requestAnimationFrame(() => {
					focusTarget.focus();
					syncActiveDescendant();
					scrollIntoViewNearest(viewport.querySelector(FOCUSED_CELL));
				});
			}
		};

		/* An unchanged commit writes nothing; a parse refusal is reported as rejected. */
		const commitEditor = (session, raw) => {
			const onCellsChange = gridProps.onCellsChange;

			if(!onCellsChange || raw === session.baseline) {
				return;
			}

			const row = table.getRowsInDisplayOrder().find((candidate) => candidate.id === session.rowId);
			const column = table.getColumn(session.columnId);
			const cellEdit = row && column ? writableCellEdit(column, row.original) : null;

			if(!cellEdit) {
				return;
			}

			const cell = row.getAllCellsByColumnId()[column.id];
			const value = cellEdit.parse ? cellEdit.parse(raw, row.original) : raw;

			if(value === undefined) {
				onCellsChange({ source: "edit", changes: [], rejected: [{ rowId: session.rowId, columnId: session.columnId, raw, reason: "invalid" }] });

				return;
			}

			onCellsChange({
				source: "edit",
				changes: [{ rowId: session.rowId, columnId: session.columnId, row: row.original, previousValue: cell ? cell.getValue() : undefined, value }],
				rejected: []
			});
		};

		const openEditor = (session) => {
			if(editing.close) {
				editing.close();
			}

			viewport.setAttribute("data-cell-editing", "");
			editing.close = openCellEditor(viewport, session, layout.cellEditEnterAdvance === true, (commit, raw, advance, refocus) => {
				closeEditor(advance, refocus);

				if(commit) {
					commitEditor(session, raw);
				}
			});
		};

		/**
		 * Opens an editor on the focused writable cell: the built-in overlay for a
		 * `control` column, the consumer's `onCellEditRequest`, or else the cell's
		 * own control, activated like a mouse would. False when nothing opens.
		 */
		const requestCellEdit = (initialText) => {
			const cell = table.getFocusedCell();
			const cellEdit = cell ? writableCellEdit(cell.column, cell.row.original) : null;

			if(cellEdit && cellEdit.control) {
				const baseline = cellEdit.format ? cellEdit.format(cell.getValue(), cell.row.original) : String(cell.getValue() === null || cell.getValue() === undefined ? "" : cell.getValue());
				const meta = cell.column.columnDef.meta || {};
				const header = cell.column.columnDef.header;

				openEditor({
					rowId: cell.row.id,
					columnId: cell.column.id,
					control: cellEdit.control,
					initialValue: initialText === undefined ? baseline : initialText,
					baseline,
					label: typeof meta.headerTitle === "string" ? meta.headerTitle : (typeof header === "string" ? header : cell.column.id)
				});

				return true;
			}

			if(cellEdit && gridProps.onCellEditRequest) {
				gridProps.onCellEditRequest({
					rowId: cell.row.id,
					columnId: cell.column.id,
					row: cell.row.original,
					previousValue: cell.getValue(),
					initialText
				});

				return true;
			}

			// Deliberate activation only: a typed character never clicks a control.
			if(!cell || initialText !== undefined) {
				return false;
			}

			const focusedCell = viewport.querySelector(FOCUSED_CELL);
			const control = focusedCell
				? ["[role=\"combobox\"]", "select", "input, textarea", "button, a, [role=\"checkbox\"], [tabindex]:not([tabindex=\"-1\"])"]
					.map((candidate) => focusedCell.querySelector(candidate)).find(Boolean)
				: null;

			if(!control) {
				return false;
			}

			control.focus();
			control.click();

			return true;
		};

		/* Lands grid focus, DOM focus and aria-activedescendant together, retrying while the row mounts. */
		const focusCell = (rowId, columnId, options) => {
			clearTimeout(timers.focusRetry);

			const attempt = (left) => {
				if(!viewport.isConnected) {
					return;
				}

				const cell = viewport.querySelector(cellQuery(rowId, columnId));

				if(!cell) {
					if(left > 0) {
						timers.focusRetry = setTimeout(() => attempt(left - 1), FOCUS_RETRY_MS);
					}

					return;
				}

				table.setFocusedCell(rowId, columnId);
				focusTarget.focus();

				if(cell.id) {
					focusTarget.setAttribute("aria-activedescendant", cell.id);
				}

				scrollIntoViewNearest(cell);

				if(options && options.edit) {
					const attemptEdit = (editsLeft) => {
						if(!cell.isConnected) {
							return;
						}

						if(cell.hasAttribute("data-cell-focused")) {
							requestCellEdit();
						} else if(editsLeft > 0) {
							timers.focusRetry = setTimeout(() => attemptEdit(editsLeft - 1), FOCUS_RETRY_MS);
						}
					};

					attemptEdit(FOCUS_RETRIES);
				}
			};

			attempt(FOCUS_RETRIES);
		};

		const api = {
			focusCell,
			clearSelection: () => {
				table.resetCellSelection(true);
				requestAnimationFrame(syncActiveDescendant);
			},
			scrollToCell: (rowId, columnId) => scrollIntoViewNearest(viewport.querySelector(cellQuery(rowId, columnId)))
		};

		publishApi(own, api);

		/**
		 * Home/End, Ctrl+Arrows, PageUp/PageDown: plain jumps collapse to the
		 * target; Shift jumps keep the range's opposite corner as anchor.
		 */
		const jumpFocus = (rowTarget, columnTarget, extend) => {
			const focused = table.getFocusedCell();
			const rows = focused ? table.getRowsInDisplayOrder() : [];
			const allColumns = displayColumns(table);
			const selectable = allColumns.filter(isSelectable);

			if(!focused || !rows.length || !selectable.length) {
				return false;
			}

			const rowIndex = focused.row.getDisplayIndex();
			const targetRowIndex = rowTarget === "first" ? 0
				: rowTarget === "last" ? rows.length - 1
					: rowTarget === "same" ? rowIndex
						: Math.min(rows.length - 1, Math.max(0, rowIndex + rowTarget.delta));
			const clampedRowIndex = clampToRendered(table, viewport, rows, rowIndex, targetRowIndex);
			const targetRow = rows[clampedRowIndex];
			const targetColumn = columnTarget === "first" ? selectable[0]
				: columnTarget === "last" ? selectable[selectable.length - 1] : focused.column;

			if(!targetRow || !targetColumn) {
				return false;
			}

			if(extend) {
				const corner = activeCorner(table);
				const bound = activeBound(table);

				table.selectCellRange({
					anchorRowId: bound && corner ? corner.rowId : focused.row.id,
					anchorColumnId: bound && corner ? corner.columnId : focused.column.id,
					focusRowId: targetRow.id,
					focusColumnId: targetColumn.id
				}, { mode: "replace" });
			} else {
				table.setFocusedCell(targetRow.id, targetColumn.id);
			}

			scrollFocusedIntoView(clampedRowIndex, rows.length, extend ? { rowId: targetRow.id, columnId: targetColumn.id } : undefined);

			return true;
		};

		/* One visual-space step, the feature's move as fallback; at an edge focus stays. */
		const moveFocusVisual = (direction) => {
			const focused = table.getFocusedCell();
			const target = focused ? stepTarget(table, viewport, { rowId: focused.row.id, columnId: focused.column.id }, direction) : null;

			if(target === "edge") {
				return;
			}

			if(target) {
				table.setFocusedCell(target.rowId, target.columnId);

				return;
			}

			table.moveCellSelection(direction);
		};

		/* One viewport of rows for PageUp/PageDown. */
		const pageJumpSize = () => {
			const row = viewport.querySelector(ROW_SELECTOR);
			const scroller = scrollerOf(viewport);
			const rowHeight = row ? row.getBoundingClientRect().height : 0;
			const viewHeight = (scroller && scroller.clientHeight) || viewport.clientHeight;

			if(!rowHeight || !viewHeight) {
				return DEFAULT_PAGE_JUMP;
			}

			return Math.max(1, Math.floor(viewHeight / rowHeight) - 1);
		};

		/* The rows after the data rows (add-row affordance, a draft row). */
		const appendedRows = () => {
			const body = viewport.querySelector("tbody");
			const rows = body ? Array.from(body.children) : [];
			const lastData = rows.map((row) => row.hasAttribute("data-row-id")).lastIndexOf(true);

			return rows.slice(lastData + 1).filter((row) => !row.hasAttribute("aria-hidden"));
		};

		const focusFirstIn = (row) => {
			const focusable = row ? row.querySelector("button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex=\"-1\"])") : null;

			if(!focusable) {
				return false;
			}

			focusable.focus();

			return doc.activeElement === focusable;
		};

		const backToGrid = (event) => {
			event.preventDefault();
			focusTarget.focus();
			syncActiveDescendant();
		};

		/* ArrowUp/ArrowDown walk the appended rows; ArrowUp off the first returns to the grid. */
		const handleAppendedKey = (event, appendedRow) => {
			const appended = appendedRows();
			const index = appended.indexOf(appendedRow);

			if(index === -1 || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) {
				return;
			}

			if(event.key === "ArrowDown") {
				if(focusFirstIn(appended[index + 1])) {
					event.preventDefault();
				}

				return;
			}

			if(index > 0 && focusFirstIn(appended[index - 1])) {
				event.preventDefault();

				return;
			}

			backToGrid(event);
		};

		const writeSelectionToClipboard = () => {
			const region = getDataGridActiveRegionGrid(table, viewport);

			if(!region) {
				return Promise.resolve(null);
			}

			const text = serializeDataGridClipboardText(region);
			const written = { text, grid: region };
			const legacy = () => {
				const scratch = el("textarea", { style: "position: fixed; opacity: 0;" });

				scratch.value = text;
				doc.body.appendChild(scratch);
				scratch.select();

				const copied = (() => {
					try {
						return doc.execCommand("copy");
					} catch(error) {
						return false;
					}
				})();

				scratch.remove();
				focusTarget.focus();

				return copied ? written : null;
			};
			const clipboardApi = typeof navigator === "undefined" ? null : navigator.clipboard;

			if(typeof ClipboardItem !== "undefined" && clipboardApi && clipboardApi.write) {
				return clipboardApi.write([new ClipboardItem({
					"text/plain": new Blob([text], { type: "text/plain" }),
					"text/html": new Blob([renderClipboardHtml(region)], { type: "text/html" })
				})]).then(() => written, legacy);
			}

			if(clipboardApi && clipboardApi.writeText) {
				return clipboardApi.writeText(text).then(() => written, legacy);
			}

			return Promise.resolve(legacy());
		};

		const clearCells = (source, activeOnly) => {
			const onCellsChange = gridProps.onCellsChange;
			const details = onCellsChange ? buildDataGridClearDetails(table, source, activeOnly, viewport) : null;

			if(details) {
				onCellsChange(details);
			}
		};

		const handleArrow = (event) => {
			const rtl = getComputedStyle(viewport).direction === "rtl";
			const horizontal = (direction) => (rtl ? (direction === "left" ? "right" : "left") : direction);
			const direction = event.key === "ArrowUp" ? "up" : event.key === "ArrowDown" ? "down" : horizontal(event.key === "ArrowLeft" ? "left" : "right");
			const extend = event.shiftKey && rangeEnabled();

			if(event.metaKey || event.ctrlKey) {
				const jumps = { up: ["first", "same"], down: ["last", "same"], left: ["same", "first"], right: ["same", "last"] };

				if(jumpFocus(jumps[direction][0], jumps[direction][1], extend)) {
					event.preventDefault();
				}

				return;
			}

			// ArrowDown off the last rendered row steps into the appended region.
			if(direction === "down" && !event.shiftKey) {
				const focused = table.getFocusedCell();
				const rendered = viewport.querySelectorAll(ROW_SELECTOR);
				const last = rendered.length ? rendered[rendered.length - 1].getAttribute("data-row-id") : null;

				if(focused && last && focused.row.id === last && focusFirstIn(appendedRows()[0])) {
					event.preventDefault();

					return;
				}
			}

			event.preventDefault();

			if(extend) {
				scrollFocusedIntoView(undefined, undefined, extendSelection(table, viewport, direction) || undefined);

				return;
			}

			const focused = table.getFocusedCell();
			const target = focused ? stepTarget(table, viewport, { rowId: focused.row.id, columnId: focused.column.id }, direction) : null;

			if(target === "edge") {
				return;
			}

			if(target) {
				table.setFocusedCell(target.rowId, target.columnId);
			} else {
				table.moveCellSelection(direction);
			}

			scrollFocusedIntoView();
		};

		const handleCopyChord = (event, cut) => {
			event.preventDefault();
			writeSelectionToClipboard().then((written) => {
				if(!written) {
					return;
				}

				if(gridProps.onCellsCopy) {
					gridProps.onCellsCopy(Object.assign({}, written, { cut }));
				}

				if(cut) {
					clearCells("cut", true);
				}
			});
		};

		const handleNamedKey = (event) => {
			const extend = event.shiftKey && rangeEnabled();

			switch(event.key) {
				case "ArrowUp":
				case "ArrowDown":
				case "ArrowLeft":
				case "ArrowRight":
					handleArrow(event);

					return true;
				case "Home":
				case "End": {
					const edge = event.key === "Home" ? "first" : "last";

					if(event.metaKey || event.ctrlKey ? jumpFocus(edge, edge, extend) : jumpFocus("same", edge, extend)) {
						event.preventDefault();
					}

					return true;
				}
				case "PageUp":
				case "PageDown":
					if(jumpFocus({ delta: (event.key === "PageUp" ? -1 : 1) * pageJumpSize() }, "same", extend)) {
						event.preventDefault();
					}

					return true;
				case "Enter":
					event.preventDefault();

					// Enter edits when an editor is wired; the Excel move-down is the fallback.
					if(event.shiftKey || !requestCellEdit()) {
						moveFocusVisual(event.shiftKey ? "up" : "down");
						scrollFocusedIntoView();
					}

					return true;
				case "F2":
					if(requestCellEdit()) {
						event.preventDefault();
					}

					return true;
				case "Tab": {
					const before = table.getFocusedCell();

					moveFocusVisual(event.shiftKey ? "left" : "right");

					const after = table.getFocusedCell();

					// Trapped only while it moved: at the edges Tab leaves the grid.
					if(after && (!before || after.id !== before.id)) {
						event.preventDefault();
						scrollFocusedIntoView();
					}

					return true;
				}
				case "Delete":
				case "Backspace":
					if(gridProps.onCellsChange) {
						clearCells("clear", false);
						event.preventDefault();
					}

					return true;
				case "Escape":
				// Consumed only while there is a selection, so a dialog still closes.
					if(table.getCellSelectionBounds().length) {
						table.resetCellSelection(true);
						requestAnimationFrame(syncActiveDescendant);
						event.preventDefault();
						event.stopPropagation();
					}

					return true;
				default:
					return false;
			}
		};

		const handleKeyDown = (event) => {
			if(event.defaultPrevented) {
				return;
			}

			const appendedRow = event.target instanceof Element ? event.target.closest("tbody > tr:not([data-row-id])") : null;

			if(appendedRow && viewport.contains(appendedRow)) {
				handleAppendedKey(event, appendedRow);

				return;
			}

			if(isInteractiveKeyTarget(event.target)) {
				// The grid pattern's exit: Escape on an in-cell control returns to the grid.
				const cell = event.key === "Escape" ? event.target.closest("td[data-col-id]") : null;

				if(cell && viewport.contains(cell)) {
					event.stopPropagation();
					backToGrid(event);
				}

				return;
			}

			const chord = (event.metaKey || event.ctrlKey) && !event.altKey;
			const keyIs = (letter) => event.key === letter || event.key === letter.toUpperCase() || event.code === `Key${letter.toUpperCase()}`;

			if(chord && keyIs("a")) {
				if(rangeEnabled()) {
					table.selectAllCells();
					requestAnimationFrame(syncActiveDescendant);
				}

				event.preventDefault();

				return;
			}

			// A focused grid is no text selection, so the native copy event won't fire.
			if(chord && clipboard && (keyIs("c") || keyIs("x"))) {
				handleCopyChord(event, keyIs("x"));

				return;
			}

			if(handleNamedKey(event)) {
				return;
			}

			const focusedCell = viewport.querySelector(FOCUSED_CELL);
			const checkbox = event.key === " " && focusedCell ? focusedCell.querySelector("[role=\"checkbox\"], input[type=\"checkbox\"]") : null;

			// Space toggles an in-cell checkbox (the row-select idiom).
			if(checkbox) {
				checkbox.click();
				event.preventDefault();

				return;
			}

			// Type-to-edit; Ctrl+Alt (AltGr) and bare Alt still type characters.
			if(event.key.length === 1 && !event.metaKey && !(event.ctrlKey && !event.altKey) && requestCellEdit(event.key)) {
				event.preventDefault();

				return;
			}

			if(event.key === " " && table.getFocusedCell()) {
				event.preventDefault();
			}
		};

		const copySelection = (event, cut) => {
			const region = getDataGridActiveRegionGrid(table, viewport);

			if(!region || !event.clipboardData) {
				return false;
			}

			event.preventDefault();

			const text = serializeDataGridClipboardText(region);

			event.clipboardData.setData("text/plain", text);
			event.clipboardData.setData("text/html", renderClipboardHtml(region));

			if(gridProps.onCellsCopy) {
				gridProps.onCellsCopy({ text, grid: region, cut });
			}

			return true;
		};

		const handleCopy = (event) => {
			if(!isEditableTarget(event.target)) {
				copySelection(event, false);
			}
		};

		const handleCut = (event) => {
			if(!isEditableTarget(event.target) && copySelection(event, true)) {
				clearCells("cut", true);
			}
		};

		const handlePaste = (event) => {
			const onCellsChange = gridProps.onCellsChange;
			const text = event.clipboardData ? event.clipboardData.getData("text/plain") : "";

			if(isEditableTarget(event.target) || !onCellsChange || !text) {
				return;
			}

			event.preventDefault();

			const result = buildDataGridPasteDetails(table, parseDataGridClipboardText(text), viewport);

			if(!result) {
				return;
			}

			onCellsChange(result.details);

			// The pasted region becomes the selection (single mode keeps the focus).
			if(rangeEnabled()) {
				selectRegion(table, result.target);
			}
		};

		/*
		 * Custom-control cells are two-step: the first press on an UNFOCUSED cell
		 * only focuses it, the second activates the control. Checkboxes keep their
		 * one-click toggle, data-cell-interactive widgets own their gestures.
		 */
		const pressed = { unfocusedControl: false, dragStarted: false, dragKey: "" };
		const twoStepControl = (target) => {
			if(!(target instanceof Element) || target.closest("[data-cell-interactive]") || target.closest("[role=\"checkbox\"], input[type=\"checkbox\"]")) {
				return null;
			}

			return target.closest("[data-cell-control]") || target.closest("button, a, select, input, textarea, [contenteditable], [role=\"combobox\"]");
		};

		const handleControlPointerDown = (event) => {
			pressed.unfocusedControl = false;

			if(event.button !== 0 || event.shiftKey || event.ctrlKey || event.metaKey || layout.cellEditMode === "click") {
				return;
			}

			const control = twoStepControl(event.target);
			const cell = control ? control.closest("td[data-col-id]") : null;

			if(!cell || !viewport.contains(cell) || cell.hasAttribute("data-cell-focused")) {
				return;
			}

			const column = table.getColumn(cell.getAttribute("data-col-id") || "");

			if(!column || !isSelectable(column)) {
				return;
			}

			pressed.unfocusedControl = true;
			// Keeps a trigger that opens on pointerdown closed.
			event.stopPropagation();
		};

		const handleControlClick = (event) => {
			if(pressed.unfocusedControl) {
				pressed.unfocusedControl = false;
				event.preventDefault();
				event.stopPropagation();
			}
		};

		const handleControlMouseDown = (event) => {
			if(!pressed.unfocusedControl) {
				return;
			}

			// The control's own mousedown must not run, so the cell's selection start runs here.
			event.stopPropagation();
			event.preventDefault();

			const cell = event.target.closest ? event.target.closest("td[data-col-id]") : null;
			const rowNode = cell ? cell.closest("tr[data-row-id]") : null;
			const rowId = rowNode ? rowNode.getAttribute("data-row-id") : null;
			const columnId = cell ? cell.getAttribute("data-col-id") : null;
			const row = rowId ? table.getRowsInDisplayOrder().find((candidate) => candidate.id === rowId) : null;
			const cellApi = row && columnId ? row.getAllCellsByColumnId()[columnId] : null;

			if(!cellApi) {
				return;
			}

			if(rangeEnabled()) {
				cellApi.getSelectionStartHandler()(event);
			} else {
				table.setFocusedCell(rowId, columnId);
			}

			focusTarget.focus();
			requestAnimationFrame(syncActiveDescendant);
		};

		const selectionKey = () => {
			const bounds = table.getCellSelectionBounds();
			const bound = bounds[bounds.length - 1];

			return `${table.getSelectedCellCount()}:${bounds.length}:${bound ? `${bound.minRowIndex},${bound.minColumnIndex},${bound.maxRowIndex},${bound.maxColumnIndex}` : ""}`;
		};

		/* A drag that grew the range swallows the click its release fires. */
		const handleDragMouseUp = () => {
			const wasDrag = pressed.dragStarted && table.getSelectedCellCount() > 1 && selectionKey() !== pressed.dragKey;

			pressed.dragStarted = false;
			viewport.removeAttribute("data-cell-selecting");

			if(!wasDrag) {
				return;
			}

			const squelch = (clickEvent) => {
				clickEvent.stopPropagation();
				clickEvent.preventDefault();
			};

			viewport.addEventListener("click", squelch, { capture: true });
			setTimeout(() => viewport.removeEventListener("click", squelch, true), 0);
		};

		const handleMouseDown = (event) => {
			if(event.button !== 0) {
				return;
			}

			requestAnimationFrame(syncActiveDescendant);

			const target = event.target instanceof Element ? event.target : null;

			// A modifier press is a selection gesture: the grid keeps the keyboard.
			if((event.shiftKey || event.metaKey || event.ctrlKey) && rangeEnabled() && target && target.closest("td[data-col-id]")) {
				setTimeout(() => focusTarget.focus(), 0);
			}

			pressed.dragStarted = Boolean(target && target.closest("td"));

			if(pressed.dragStarted) {
				pressed.dragKey = selectionKey();
				viewport.setAttribute("data-cell-selecting", "");
			}

			if(target && target.closest("[data-slot=data-grid-cell-fill-handle]")) {
				event.preventDefault();
				event.stopPropagation();
				startFillSession(table, viewport, gridProps.onCellsChange || null);
			}
		};

		/* Opt-in single-click editing: a plain click on the focused cell edits. */
		const handleClickToEdit = (event) => {
			const cell = layout.cellEditMode === "click" && !event.shiftKey && !event.ctrlKey && !event.metaKey && !isInteractiveKeyTarget(event.target) && event.target.closest
				? event.target.closest("td")
				: null;

			if(cell && cell.hasAttribute("data-cell-focused")) {
				requestCellEdit();
			}
		};

		/* Double-click edits the cell the first click focused (Sheets). */
		const handleDoubleClick = (event) => {
			const cell = !isInteractiveKeyTarget(event.target) && event.target.closest ? event.target.closest("td") : null;

			if(cell && cell.hasAttribute("data-cell-focused")) {
				requestCellEdit();
			}
		};

		const previous = { tabIndex: focusTarget.getAttribute("tabindex"), outline: focusTarget.style.outline };
		const listeners = [
			[viewport, "pointerdown", handleControlPointerDown],
			[viewport, "mousedown", handleControlMouseDown],
			[viewport, "click", handleControlClick],
			[viewport, "mousedown", handleMouseDown],
			[viewport, "click", handleClickToEdit],
			[viewport, "dblclick", handleDoubleClick],
			[doc, "mouseup", handleDragMouseUp]
		].concat(keyboard ? [[viewport, "keydown", handleKeyDown]] : [])
			.concat(clipboard ? [[viewport, "copy", handleCopy], [viewport, "cut", handleCut], [viewport, "paste", handlePaste]] : []);

		if(keyboard) {
			focusTarget.tabIndex = 0;
			// The focused CELL ring is the indicator, not an outline around the grid.
			focusTarget.style.outline = "none";
		}

		listeners.forEach(([target, type, handler]) => target.addEventListener(type, handler));

		const toBound = (bound) => ({
			minRowIndex: bound.minRowIndex,
			maxRowIndex: bound.maxRowIndex,
			minColumnIndex: bound.minColumnIndex,
			maxColumnIndex: bound.maxColumnIndex
		});
		const subscription = table.atoms.cellSelection.subscribe(() => {
			const onCellSelectionChange = gridProps.onCellSelectionChange;

			if(!onCellSelectionChange) {
				return;
			}

			const focused = table.getFocusedCell();
			const active = activeBound(table);

			onCellSelectionChange({
				focused: focused ? { rowId: focused.row.id, columnId: focused.column.id } : null,
				bounds: table.getCellSelectionBounds().map(toBound),
				activeBound: active ? toBound(active) : null,
				visibleCellCount: getDataGridVisibleSelectedCellCount(table, viewport)
			});
		});

		onDispose(() => {
			listeners.forEach(([target, type, handler]) => target.removeEventListener(type, handler));

			if(keyboard) {
				if(previous.tabIndex === null) {
					focusTarget.removeAttribute("tabindex");
				} else {
					focusTarget.setAttribute("tabindex", previous.tabIndex);
				}

				focusTarget.style.outline = previous.outline;
				focusTarget.removeAttribute("aria-activedescendant");
			}

			viewport.removeAttribute("data-cell-selecting");
			subscription.unsubscribe();
			clearTimeout(timers.focusRetry);

			if(editing.close) {
				editing.close();
			}

			publishApi(own, null, api);
		});
	});

	return anchor;
};

/* The nearest ancestor that actually scrolls. */
const scrollerOf = (node) => {
	const scroller = [node].concat((() => {
		const chain = [];
		const walk = (current) => {
			if(current) {
				chain.push(current);
				walk(current.parentElement);
			}
		};

		walk(node.parentElement);

		return chain;
	})()).find((candidate) => candidate.scrollHeight > candidate.clientHeight);

	return scroller || null;
};

/* Pagination renders a window of the display order: walk the jump back to a rendered row. */
const clampToRendered = (table, viewport, rows, fromIndex, targetIndex) => {
	if(table.getRowModel().rows.length === rows.length) {
		return targetIndex;
	}

	const rendered = new Set(table.getRowModel().rows.map((row) => row.id));

	Array.from(viewport.querySelectorAll(ROW_SELECTOR)).forEach((row) => rendered.add(row.getAttribute("data-row-id")));

	const step = targetIndex >= fromIndex ? -1 : 1;
	const walk = (index) => (index !== fromIndex && rows[index] && !rendered.has(rows[index].id) ? walk(index + step) : index);

	return walk(targetIndex);
};

/* ------------------------------------------------------------------------- *
 * Bulk edit bar.
 * ------------------------------------------------------------------------- */

/**
 * `DataGridSelectionBar({ label?, clearLabel?, onClear?, class? }, ...controls)`:
 * a floating toolbar over the row selection, hidden while nothing is
 * selected.
 *
 * @param {object} [props]
 * @param {Function} [props.label] (count) => content; default "N selected"
 * @param {*} [props.clearLabel] default "Clear"
 * @param {Function} [props.onClear]
 * @returns {*}
 */
export const DataGridSelectionBar = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ["class", "label", "clearLabel", "onClear"]);
	const grid = useDataGrid();
	const table = grid.table;

	if(!table.atoms.rowSelection) {
		return null;
	}

	const count = () => table.getSelectedRowModel().rows.length;

	return when(() => count() > 0, () => withDataGrid(grid, () => el("div", {
		"data-slot": "data-grid-selection-bar",
		class: cn("bg-background rounded-lg sticky inset-x-0 bottom-4 z-40 mx-auto flex w-fit max-w-[calc(100%-2rem)] flex-wrap items-center gap-3 border px-4 py-2.5 shadow-lg", own.class)
	},
	el("span", { class: "text-foreground text-sm font-medium" }, () => (own.label ? own.label(count()) : `${count()} selected`)),
	el("div", { class: "flex flex-1 flex-wrap items-center justify-end gap-2.5" },
		...children,
		Button({
			variant: "ghost",
			size: "sm",
			onclick: () => {
				table.resetRowSelection();

				if(own.onClear) {
					own.onClear();
				}
			}
		}, own.clearLabel === undefined ? "Clear" : read(own.clearLabel))))));
};
