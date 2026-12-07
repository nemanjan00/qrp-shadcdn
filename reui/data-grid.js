/**
 * reui/data-grid.js — Data Grid: ReUI's TanStack-powered grid on qrp.
 *
 *   const table = useDataGridTable({ columns, data, initialState: { pagination: { pageIndex: 0, pageSize: 5 } } });
 *
 *   DataGrid({ table, recordCount: data.length, tableLayout: { columnsPinnable: true } }, () =>
 *     el("div", { class: "w-full space-y-2.5" },
 *       DataGridContainer(DataGridScrollArea(DataGridTable())),
 *       DataGridPagination()));
 *
 * The table engine is `@tanstack/table-core` v9 (an optional peer
 * dependency, imported only here): sorting, filtering, paging, pinning,
 * sizing, ordering, visibility, selection and expansion. Its state atoms are
 * qrp state, so every part below reads them in thunks and updates in place.
 * Row virtualization uses `@tanstack/virtual-core`.
 *
 * DataGrid's children run inside the grid: pass them as thunks (as above) so
 * `useDataGrid()` finds the grid while they are built, the way React's
 * context does. Column `header` / `cell` renderers are called inside it too.
 *
 * Ported from ReUI (https://reui.io/docs/components/data-grid, MIT, Keenthemes).
 */

import { el, state, effect, untracked, batch, list, when, onDispose, onChange } from "@nemanjan00/qrp";
import {
	constructTable,
	tableFeatures,
	cellSelectionFeature,
	columnFacetingFeature,
	columnFilteringFeature,
	columnOrderingFeature,
	columnPinningFeature,
	columnResizingFeature,
	columnSizingFeature,
	columnVisibilityFeature,
	createExpandedRowModel,
	createFacetedRowModel,
	createFacetedUniqueValues,
	createFilteredRowModel,
	createPaginatedRowModel,
	createSortedRowModel,
	globalFilteringFeature,
	metaHelper,
	rowExpandingFeature,
	rowPaginationFeature,
	rowPinningFeature,
	rowSelectionFeature,
	rowSortingFeature,
	sortFn_alphanumeric,
	sortFn_alphanumericCaseSensitive,
	sortFn_basic,
	sortFn_datetime,
	sortFn_text,
	sortFn_textCaseSensitive,
	functionalUpdate
} from "@tanstack/table-core";
import { Virtualizer, elementScroll, observeElementOffset, observeElementRect } from "@tanstack/virtual-core";
import { parseArgs, pick, cn as baseCn, read, uid } from "../utils/index.js";
import { Button } from "../components/button.js";
import { Checkbox } from "../components/checkbox.js";
import { Spinner } from "../components/spinner.js";
import { Skeleton } from "../components/skeleton.js";
import { Input } from "../components/input.js";
import { Separator } from "../components/separator.js";
import { Popover, PopoverTrigger, PopoverContent } from "../components/popover.js";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../components/select.js";
import {
	DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem,
	DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuCheckboxItem, DropdownMenuSub,
	DropdownMenuSubTrigger, DropdownMenuSubContent
} from "../components/dropdown-menu.js";
import {
	ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon, CheckIcon, ArrowLeftToLineIcon, ArrowRightToLineIcon,
	ArrowLeftIcon, ArrowRightIcon, Settings2Icon, PinOffIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon,
	CirclePlusIcon, GripVerticalIcon, GripHorizontalIcon
} from "../icons/index.js";
import { Badge } from "./badge.js";
import {
	closestCenter as dndClosestCenter, closestCorners as dndClosestCorners, measure as dndMeasure,
	getFirstCollision as dndFirstCollision, defaultAnnouncements as DND_ANNOUNCEMENTS,
	SCREEN_READER_INSTRUCTIONS as DND_INSTRUCTIONS
} from "./sortable.core.js";

// --- classes ----------------------------------------------------------------

// utils/merge.js files every `border-*` it does not know as a border color, so
// `border-separate` and `border-spacing-0`, or `before:border-e` and
// `before:border-primary`, knock each other out. ReUI's strings rely on
// tailwind-merge keeping them, so the grid resolves those groups itself.
// TODO(qrp-shadcdn): teach utils/merge.js border-collapse, border-spacing and
// the logical border-s / border-e widths.
const OWN_GROUPS = [
	["border-collapse", /^border-(separate|collapse)$/],
	["border-spacing", /^border-spacing(-|$)/],
	["border-w-e", /^border-e(-\d+)?$/],
	["border-w-s", /^border-s(-\d+)?$/]
];

const splitClass = (token) => {
	const depth = { value: 0, cut: -1 };

	[...token].forEach((char, index) => {
		if(char === "[" || char === "(") {
			depth.value += 1;
		} else if(char === "]" || char === ")") {
			depth.value -= 1;
		} else if(char === ":" && depth.value === 0) {
			depth.cut = index;
		}
	});

	return { variant: token.slice(0, depth.cut + 1), utility: token.slice(depth.cut + 1).replace(/^!|!$/g, "") };
};

const cn = (...inputs) => {
	const tokens = inputs.flat(Infinity).filter((input) => input && typeof input === "string").join(" ").split(/\s+/).filter(Boolean);
	const own = new Map();
	const rest = tokens.filter((token) => {
		const { variant, utility } = splitClass(token);
		const group = OWN_GROUPS.find(([, pattern]) => pattern.test(utility));

		if(!group) {
			return true;
		}

		own.delete(`${variant}|${group[0]}`);
		own.set(`${variant}|${group[0]}`, token);

		return false;
	});

	return [baseCn(rest.join(" ")), ...own.values()].filter(Boolean).join(" ");
};

// --- reactivity: table-core atoms on qrp state ------------------------------

/**
 * A writable atom: the value lives in a closure, a qrp state counter carries
 * the dependency. Values are never wrapped in a proxy, so table-core keeps
 * comparing its own references.
 */
const writableAtom = (initial, compare = Object.is) => {
	const version = state({ n: 0 });
	const box = { value: initial };
	const atom = {
		get: () => {
			// Read for tracking: effects reading the atom re-run on writes.
			version.n;

			return box.value;
		},
		set: (updater) => {
			const next = typeof updater === "function" ? updater(box.value) : updater;

			if(compare(box.value, next)) {
				return;
			}

			box.value = next;
			version.n += 1;
		},
		subscribe: (listener) => subscribeAtom(atom, listener)
	};

	return atom;
};

/** A derived atom: recomputed on read, stable while `compare` says equal. */
const readonlyAtom = (fn, compare = Object.is) => {
	const cache = { has: false, value: undefined };
	const atom = {
		get: () => {
			const next = fn();

			if(!cache.has || !compare(cache.value, next)) {
				cache.value = next;
				cache.has = true;
			}

			return cache.value;
		},
		subscribe: (listener) => subscribeAtom(atom, listener)
	};

	return atom;
};

const subscribeAtom = (atom, listener) => {
	const handle = onChange(() => atom.get(), (next) => listener(next));

	return { unsubscribe: () => handle.dispose() };
};

/** table-core's reactivity bindings, backed by qrp. */
const qrpReactivity = () => ({
	createOptionsStore: true,
	wrapExternalAtoms: false,
	addSubscription: () => {},
	unmount: () => {},
	schedule: (fn) => queueMicrotask(fn),
	batch: (fn) => {
		batch(fn);
	},
	untrack: (fn) => untracked(fn),
	createWritableAtom: (value, options) => writableAtom(value, options && options.compare),
	createReadonlyAtom: (fn, options) => readonlyAtom(fn, options && options.compare)
});

// --- features ---------------------------------------------------------------

/**
 * The batteries-included feature bundle every ReUI data-grid example builds
 * on: visibility, ordering, pinning, sizing + resizing, filtering + faceting,
 * global filtering, sorting, pagination, row selection, expansion, row
 * pinning, cell selection, and every built-in sort function.
 */
export const dataGridFeatures = tableFeatures({
	columnVisibilityFeature,
	columnOrderingFeature,
	columnPinningFeature,
	columnSizingFeature,
	columnResizingFeature,
	columnFilteringFeature,
	columnFacetingFeature,
	globalFilteringFeature,
	rowSortingFeature,
	rowPaginationFeature,
	rowSelectionFeature,
	rowExpandingFeature,
	rowPinningFeature,
	cellSelectionFeature,
	sortedRowModel: createSortedRowModel(),
	filteredRowModel: createFilteredRowModel(),
	paginatedRowModel: createPaginatedRowModel(),
	expandedRowModel: createExpandedRowModel(),
	facetedRowModel: createFacetedRowModel(),
	facetedUniqueValues: createFacetedUniqueValues(),
	sortFns: {
		alphanumeric: sortFn_alphanumeric,
		alphanumericCaseSensitive: sortFn_alphanumericCaseSensitive,
		basic: sortFn_basic,
		datetime: sortFn_datetime,
		text: sortFn_text,
		textCaseSensitive: sortFn_textCaseSensitive
	},
	columnMeta: metaHelper()
});

/** A controlled slice: plain value, thunk, or `[state, key]`. */
const readSlice = (source) => (Array.isArray(source) && source.length === 2 && typeof source[1] === "string" && source[0] && typeof source[0] === "object"
	? source[0][source[1]]
	: read(source));

const isTuple = (source) => Array.isArray(source) && source.length === 2 && typeof source[1] === "string" && source[0] && typeof source[0] === "object" && !Array.isArray(source[0]);

const changeKey = (key) => `on${key.charAt(0).toUpperCase()}${key.slice(1)}Change`;

/**
 * Creates the grid's TanStack table on qrp reactivity — the `useTable` of the
 * React version. Takes every table-core option; `features` defaults to
 * `dataGridFeatures`.
 *
 * - `data` / `columns` (and `pageCount` / `rowCount`): values, or thunks re-read
 *   when the state they read changes.
 * - `state`: controlled slices, each a value, a thunk or `[state, key]`; a
 *   tuple without its `on<Slice>Change` is written back automatically.
 * - Uncontrolled slices start from `initialState` and live in the table.
 *
 * `table.state` is the current state snapshot (reactive in a thunk).
 *
 * @param {object} options table-core options
 * @returns {object} the table instance
 */
export const useDataGridTable = (options) => {
	const [own, rest] = pick(options, ["data", "columns", "state", "features", "pageCount", "rowCount"]);
	const resolved = Object.assign({}, rest, {
		features: Object.assign({ coreReactivityFeature: qrpReactivity() }, own.features || dataGridFeatures),
		data: untracked(() => read(own.data) || []),
		columns: untracked(() => read(own.columns) || [])
	});

	if(own.state) {
		const controlled = {};

		Object.keys(own.state).forEach((key) => {
			const source = own.state[key];

			Object.defineProperty(controlled, key, { enumerable: true, configurable: true, get: () => readSlice(source) });

			if(isTuple(source) && !resolved[changeKey(key)]) {
				resolved[changeKey(key)] = (updater) => {
					source[0][source[1]] = functionalUpdate(updater, untracked(() => source[0][source[1]]));
				};
			}
		});

		resolved.state = controlled;
	}

	// Counts a server-side grid recomputes as it pages: values or thunks.
	["pageCount", "rowCount"].filter((key) => own[key] !== undefined).forEach((key) => {
		resolved[key] = untracked(() => read(own[key]));
	});

	const table = constructTable(resolved);

	["pageCount", "rowCount"].filter((key) => typeof own[key] === "function").forEach((key) => {
		onChange(() => own[key](), (value) => table.setOptions((old) => Object.assign({}, old, { [key]: value })));
	});

	if(typeof own.data === "function") {
		onChange(() => own.data(), (data) => table.setOptions((old) => Object.assign({}, old, { data: data || [] })));
	}

	if(typeof own.columns === "function") {
		onChange(() => own.columns(), (columns) => table.setOptions((old) => Object.assign({}, old, { columns: columns || [] })));
	}

	Object.defineProperty(table, "state", { configurable: true, get: () => table.store.get() });
	passedOptions.set(table, options);

	return table;
};

// React's useTable hands components `table.options` as the caller passed
// them, without the features' defaults (rowSelectionFeature defaults
// `enableRowSelection` to true): the grid reads such flags from here.
const passedOptions = new WeakMap();
const passedOption = (table, key) => (passedOptions.has(table) ? passedOptions.get(table)[key] : table.options[key]);

// --- i18n -------------------------------------------------------------------

const DEFAULT_DATA_GRID_LABELS = Object.freeze({
	sortAscending: "Asc",
	sortDescending: "Desc",
	pinColumnStart: "Pin to left",
	pinColumnEnd: "Pin to right",
	moveColumnStart: "Move to left",
	moveColumnEnd: "Move to right",
	columnsMenu: "Columns",
	unpinColumn: (title) => `Unpin ${title} column`,
	toggleColumns: "Toggle Columns",
	rowCreate: "Add row",
	pinRow: "Pin row",
	unpinRow: "Unpin row",
	selectRow: "Select row",
	selectAll: "Select all",
	expandRow: "Expand row",
	collapseRow: "Collapse row",
	dragToReorder: "Drag to reorder",
	dragToReorderRow: "Drag to reorder row",
	reorderingUnavailable: "Reordering unavailable",
	loading: "Loading...",
	empty: "No data available",
	allRowsLoaded: "All records loaded",
	rowsPerPage: "Rows per page",
	paginationInfo: ({ from, to, count }) => `${from} - ${to} of ${count}`,
	previousPage: "Go to previous page",
	nextPage: "Go to next page",
	goToPage: (page) => `Go to page ${page}`,
	paginationEllipsis: "...",
	filterSelectedCount: (count) => `${count} selected`,
	filterNoResults: "No results found.",
	filterClear: "Clear filters"
});

const DEFAULT_DATA_GRID_I18N = Object.freeze({ labels: DEFAULT_DATA_GRID_LABELS });

/**
 * The built-in labels with `overrides.labels` merged over them (shallow, so a
 * replaced function label never gets a default back).
 *
 * @param {{ labels?: object }} [overrides]
 * @returns {{ labels: object }}
 */
export const mergeDataGridI18n = (overrides) => {
	if(!overrides || !overrides.labels) {
		return DEFAULT_DATA_GRID_I18N;
	}

	return { labels: Object.assign({}, DEFAULT_DATA_GRID_LABELS, overrides.labels) };
};

// --- grid context -----------------------------------------------------------

// The grid being built. Parts read it while they are constructed, the way a
// React part reads its provider; every later render re-enters it.
const gridStack = [];

const lastGrid = { current: null };

/**
 * Runs `fn` inside `grid` (from `useDataGrid()`), so grid parts built later —
 * in an event handler, or a branch that rebuilds — find the right grid when
 * a page has several.
 *
 * @param {object} grid
 * @param {Function} fn
 * @returns {*} what `fn` returns
 */
export const withDataGrid = (grid, fn) => withGrid(grid, fn);

const withGrid = (grid, fn) => {
	gridStack.push(grid);

	try {
		return untracked(fn);
	} finally {
		gridStack.pop();
	}
};

/**
 * The enclosing grid: `{ table, props, recordCount, isLoading, i18n, gridId,
 * autoSize }`. Call it while a DataGrid child (or a column renderer) is being
 * built.
 *
 * @returns {object}
 */
export const useDataGrid = () => {
	// A branch rebuilt later (a when() inside a grid child) runs outside the
	// construction stack: it gets the most recently built grid.
	const grid = gridStack[gridStack.length - 1] || lastGrid.current;

	if(!grid) {
		throw new Error("useDataGrid must be used within a DataGrid (pass its children as thunks)");
	}

	return grid;
};

/**
 * A reactive child built inside the grid: `fn` is tracked, so content that
 * reads state (a footer counting visible columns) rebuilds when it changes.
 */
const reactiveIn = (grid, fn) => () => {
	gridStack.push(grid);

	try {
		return fn();
	} finally {
		gridStack.pop();
	}
};

/** Optional content: a function is a reactive child built inside the grid. */
const slotContent = (grid, content) => (typeof content === "function" ? reactiveIn(grid, content) : content);

/** Calls a renderer inside the grid, untracked: it rebuilds only with its row or header. */
const renderIn = (grid, fn) => withGrid(grid, fn);

/**
 * Renders a column def's `header` / `cell` / `footer`: a function is called
 * with the context, anything else is returned as is.
 */
export const flexRender = (comp, context) => {
	if(comp === null || comp === undefined) {
		return null;
	}

	return typeof comp === "function" ? comp(context) : comp;
};

const layoutOf = (grid) => grid.props.tableLayout || {};
const classNamesOf = (grid) => grid.props.tableClassNames || {};

// --- table helpers ----------------------------------------------------------

/** Label for headers / column visibility: `meta.headerTitle`, string `columnDef.header`, or `column.id`. */
export const getColumnHeaderLabel = (column) => {
	const meta = column.columnDef.meta;

	if(meta && typeof meta.headerTitle === "string") {
		return meta.headerTitle;
	}

	if(typeof column.columnDef.header === "string") {
		return column.columnDef.header;
	}

	return String(column.id);
};

/**
 * meta.headerColSpan: the sibling leaves each owning leaf's header covers, by
 * owner id.
 */
export const getDataGridHeaderSpans = (table) => {
	const spans = new Map();
	const families = [table.getStartVisibleLeafColumns(), table.getCenterVisibleLeafColumns(), table.getEndVisibleLeafColumns()];

	families.forEach((family) => {
		let index = 0;

		while(index < family.length) {
			const owner = family[index];
			const meta = owner.columnDef.meta || {};
			const span = Math.floor(meta.headerColSpan ?? 1);

			if(span >= 2) {
				const siblings = owner.parent ? owner.parent.columns : table.getAllColumns();
				const at = siblings.findIndex((sibling) => sibling.id === owner.id);
				const intended = at < 0 ? [] : siblings.slice(at + 1, at + span).filter((sibling) => sibling.getIsVisible());
				const covered = [];

				intended.every((sibling) => {
					const next = family[index + 1 + covered.length];

					if(!next || next.id !== sibling.id) {
						return false;
					}

					covered.push(next);

					return true;
				});

				if(covered.length) {
					spans.set(owner.id, covered);
					index += covered.length;
				}
			}

			index += 1;
		}
	});

	return spans;
};

/** Row and column ids are consumer strings; DOM ids cannot carry spaces or quotes. */
export const toDataGridDomId = (value) => String(value).replace(/[^\w-]/g, "_");

/** The td contract for spreadsheet selection. */
export const getDataGridCellSelectionCellAttrs = (cell) => {
	const selected = cell.getIsSelected();
	const edges = cell.getSelectionEdges();

	return {
		"aria-selected": selected,
		"data-col-id": cell.column.id,
		"data-cell-selected": selected || undefined,
		"data-cell-focused": cell.getIsFocused() || undefined,
		"data-cell-edge-top": edges.top || undefined,
		"data-cell-edge-right": edges.right || undefined,
		"data-cell-edge-bottom": edges.bottom || undefined,
		"data-cell-edge-left": edges.left || undefined
	};
};

/** Selection chrome for a body td under `tableLayout.cellSelection`. */
export const dataGridCellSelectionCellClasses = cn(
	"relative select-none",
	"data-[cell-selected]:bg-primary/4",
	"data-[cell-selected]:data-pinned:bg-[color-mix(in_oklab,var(--primary)_4%,var(--data-grid-surface,var(--data-grid-card-surface,var(--background))))]",
	"data-[cell-focused]:bg-transparent!",
	"data-[cell-focused]:data-pinned:bg-[color:var(--data-grid-surface,var(--data-grid-card-surface,var(--background)))]!",
	"data-[cell-selected]:before:pointer-events-none data-[cell-selected]:before:absolute data-[cell-selected]:before:top-[var(--data-grid-overlay-top,-1px)] data-[cell-selected]:before:start-[var(--data-grid-overlay-start,-1px)] data-[cell-selected]:before:end-[var(--data-grid-overlay-end,-1px)] data-[cell-selected]:before:bottom-[var(--data-grid-overlay-bottom,-1px)] data-[cell-selected]:before:border-primary data-[cell-selected]:before:content-['']",
	"data-[cell-focused]:before:pointer-events-none data-[cell-focused]:before:absolute data-[cell-focused]:before:top-[var(--data-grid-overlay-top,-1px)] data-[cell-focused]:before:start-[var(--data-grid-overlay-start,-1px)] data-[cell-focused]:before:end-[var(--data-grid-overlay-end,-1px)] data-[cell-focused]:before:bottom-[var(--data-grid-overlay-bottom,-1px)] data-[cell-focused]:before:border-primary data-[cell-focused]:before:content-['']",
	"data-[cell-selected]:before:border-e data-[cell-selected]:before:border-b",
	"data-[cell-selected]:not-data-[cell-edge-right]:before:border-e-border",
	"data-[cell-selected]:not-data-[cell-edge-bottom]:before:border-b-border",
	"data-[cell-focused]:not-data-[cell-selected]:before:border",
	"data-[cell-edge-top]:before:border-t data-[cell-edge-right]:before:border-e data-[cell-edge-bottom]:before:border-b data-[cell-edge-left]:before:border-s",
	"in-data-[cell-filling]:data-[cell-selected]:before:hidden",
	"in-data-[cell-filling]:data-[cell-focused]:before:hidden",
	"in-data-[cell-editing]:data-[cell-focused]:before:hidden",
	"in-[tr:last-child]:[--data-grid-overlay-bottom:0px]",
	"in-[tr:first-child]:[--data-grid-overlay-top:0px]",
	"first:[--data-grid-overlay-start:0px]",
	"last:[--data-grid-overlay-end:0px]",
	"[&:has(+td[data-pinned])]:[--data-grid-overlay-end:0px]",
	"[&:has(+[data-slot=data-grid-table-fill-body-cell]:last-child)]:[--data-grid-overlay-end:0px]",
	"[&:has(+[data-slot=data-grid-table-fill-body-cell]+td[data-pinned])]:[--data-grid-overlay-end:0px]",
	"[td[data-pinned]+&]:[--data-grid-overlay-start:0px]",
	"data-[cell-fill-target]:bg-primary/4",
	"data-[cell-fill-target]:data-pinned:bg-[color-mix(in_oklab,var(--primary)_4%,var(--data-grid-surface,var(--data-grid-card-surface,var(--background))))]"
);

// --- autoSize ---------------------------------------------------------------

const AUTO_SIZE_SETTLE_MS = 150;

/**
 * The `meta.autoSize` coordinator: the first sight of an autoSize column
 * absorbs the viewport's free space into its width, later measurements reflow
 * it, and a width the user dragged is never touched.
 */
const createDataGridAutoSizeController = (table) => {
	const bookkeeping = { applied: null, settleTimer: null, pendingFreeSpace: 0, lastCommitAt: 0 };
	const sizing = () => table.atoms.columnSizing.get();
	const autoSizeColumn = () => table.getVisibleLeafColumns().find((column) => (column.columnDef.meta || {}).autoSize && column.getCanResize());

	const resolveReflow = (freeSpace) => {
		const applied = bookkeeping.applied;

		if(!applied) {
			return null;
		}

		const column = autoSizeColumn();

		if(!column || column.id !== applied.columnId) {
			return null;
		}

		const currentSize = sizing()[applied.columnId];

		if(currentSize !== undefined && currentSize !== applied.grown) {
			return null;
		}

		const freeAtBase = freeSpace + (applied.grown - applied.base);
		const resolvedMinSize = column.columnDef.minSize;
		const hasConsumerMinSize = (table.options.defaultColumn && table.options.defaultColumn.minSize !== undefined) || resolvedMinSize !== table.getDefaultColumnDef().minSize;
		const floor = hasConsumerMinSize && resolvedMinSize !== undefined ? resolvedMinSize : applied.base;

		return { applied, target: Math.max(floor, applied.base + freeAtBase), maxSize: column.columnDef.maxSize };
	};

	const reflow = (freeSpace) => {
		const resolved = resolveReflow(freeSpace);

		if(!resolved || Math.abs(resolved.target - resolved.applied.grown) < 1) {
			return false;
		}

		bookkeeping.applied = Object.assign({}, resolved.applied, { grown: resolved.target });
		table.setColumnSizing((old) => Object.assign({}, old, { [resolved.applied.columnId]: resolved.target }));

		return true;
	};

	return {
		preview: (freeSpace) => {
			const resolved = untracked(() => resolveReflow(freeSpace));

			return resolved
				? { columnId: resolved.applied.columnId, current: Math.min(resolved.applied.grown, resolved.maxSize), size: Math.min(resolved.target, resolved.maxSize) }
				: null;
		},
		adopt: (columnId, size) => {
			if(bookkeeping.applied && bookkeeping.applied.columnId === columnId) {
				bookkeeping.applied = Object.assign({}, bookkeeping.applied, { grown: size });
			}
		},
		apply: (freeSpace) => untracked(() => {
			const columnSizing = sizing();

			if(bookkeeping.applied && columnSizing[bookkeeping.applied.columnId] === undefined) {
				bookkeeping.applied = null;
			}

			const column = autoSizeColumn();

			if(column && bookkeeping.applied && bookkeeping.applied.columnId === column.id) {
				bookkeeping.pendingFreeSpace = freeSpace;
				const now = Date.now();

				if(now - bookkeeping.lastCommitAt > AUTO_SIZE_SETTLE_MS) {
					bookkeeping.lastCommitAt = now;

					return reflow(freeSpace);
				}

				clearTimeout(bookkeeping.settleTimer);
				bookkeeping.settleTimer = setTimeout(() => {
					bookkeeping.settleTimer = null;
					bookkeeping.lastCommitAt = Date.now();
					reflow(bookkeeping.pendingFreeSpace);
				}, AUTO_SIZE_SETTLE_MS);

				return false;
			}

			const fillWidth = Math.max(0, freeSpace);

			if(fillWidth <= 0 || !column) {
				return false;
			}

			const currentSize = columnSizing[column.id];

			if(currentSize !== undefined && currentSize !== (bookkeeping.applied && bookkeeping.applied.grown)) {
				return false;
			}

			const revert = bookkeeping.applied && columnSizing[bookkeeping.applied.columnId] === bookkeeping.applied.grown ? bookkeeping.applied : null;
			const base = columnSizing[column.id] ?? column.getSize();
			const grown = base + fillWidth;

			bookkeeping.applied = { columnId: column.id, base, grown };
			table.setColumnSizing((old) => {
				const next = Object.assign({}, old, { [column.id]: grown });

				if(revert && next[revert.columnId] === revert.grown) {
					next[revert.columnId] = revert.base;
				}

				return next;
			});

			return true;
		})
	};
};

// --- DataGrid ---------------------------------------------------------------

const DEFAULT_TABLE_LAYOUT = {
	dense: false,
	cellBorder: false,
	rowBorder: true,
	rowRounded: false,
	stripped: false,
	headerSticky: false,
	headerBackground: false,
	footerBackground: false,
	headerBorder: true,
	width: "fixed",
	columnsVisibility: false,
	columnsResizable: false,
	columnsPinnable: false,
	columnsMovable: false,
	columnsDraggable: false,
	rowsDraggable: false,
	rowsPinnable: false,
	cellSelection: false,
	cellFillHandle: false
};

const DEFAULT_TABLE_CLASS_NAMES = {
	base: "",
	header: "",
	headerRow: "",
	headerSticky: "sticky top-0 z-40 bg-background/90 backdrop-blur-xs",
	body: "",
	bodyRow: "",
	footer: "",
	edgeCell: ""
};

const GRID_KEYS = [
	"table", "recordCount", "isLoading", "i18n", "loadingMode", "loadingMessage", "fetchingMoreMessage",
	"allRowsLoadedMessage", "emptyMessage", "tableLayout", "tableClassNames", "onRowClick", "onCellsChange",
	"onCellEditRequest", "onCellSelectionChange", "onCellsCopy", "onRowCreate", "rowCreateLabel", "appendRow",
	"getRowStatus", "getCellStatus"
];

/**
 * The grid provider. Renders no element of its own: its children (thunks,
 * built inside the grid) are returned as they are.
 *
 * @param {object} props
 * @param {object} props.table the table from useDataGridTable()
 * @param {number|Function} props.recordCount total records (thunk for live counts)
 * @param {boolean|Function} [props.isLoading]
 * @param {object|Function} [props.i18n] `{ labels }` overrides (thunk to switch locale)
 * @param {object} [props.tableLayout] dense, cellBorder, rowBorder, rowRounded, stripped, headerBackground, headerBorder, headerSticky, width, columnsVisibility, columnsResizable, columnsResizeMode, columnsPinnable, columnsMovable, columnsDraggable, rowsDraggable, rowsPinnable, cellSelection, cellSelectionMode, cellFillHandle, cellFillHandleVariant, cellEditMode, cellEditEnterAdvance
 * @param {object} [props.tableClassNames] base, header, headerRow, headerSticky, body, bodyRow, footer, edgeCell, rowNew, rowDirty, rowDeleted, rowPinned, rowCreate, cellFillHandle
 * @param {("skeleton"|"spinner")} [props.loadingMode]
 * @param {Function} [props.onRowClick] (row) => void
 * @param {Function} [props.onRowCreate] renders an "Add row" row
 * @param {Function} [props.getRowStatus] (row) => "new" | "dirty" | "deleted" | undefined
 * @param {Function} [props.getCellStatus] (row, columnId) => "dirty" | "invalid" | undefined
 */
export const DataGrid = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, GRID_KEYS);
	const table = own.table;

	if(!table) {
		throw new Error("DataGrid requires a \"table\" prop");
	}

	const merged = Object.assign({ loadingMode: "skeleton" }, own, {
		tableLayout: Object.assign({}, DEFAULT_TABLE_LAYOUT, own.tableLayout || {}),
		tableClassNames: Object.assign({}, DEFAULT_TABLE_CLASS_NAMES, own.tableClassNames || {})
	});
	const layout = merged.tableLayout;

	if(layout.columnsResizable && layout.columnsResizeMode && table.options.columnResizeMode !== layout.columnsResizeMode) {
		table.setOptions((old) => Object.assign({}, old, { columnResizeMode: layout.columnsResizeMode }));
	}

	if(layout.cellSelection && table.atoms.cellSelection && table.options.autoResetCellSelection !== false) {
		table.setOptions((old) => Object.assign({}, old, { autoResetCellSelection: false }));
	}

	const grid = {
		table,
		props: merged,
		gridId: `${uid("data-grid")}-`,
		autoSize: createDataGridAutoSizeController(table),
		get recordCount() {
			return Number(read(merged.recordCount)) || 0;
		},
		get isLoading() {
			return Boolean(read(merged.isLoading));
		},
		get i18n() {
			return mergeDataGridI18n(read(merged.i18n));
		}
	};

	// A page flip clears a cell selection: rendered row indexes re-base per page.
	if(layout.cellSelection && table.atoms.cellSelection) {
		onChange(() => {
			const pagination = table.atoms.pagination ? table.atoms.pagination.get() : null;

			return pagination ? `${pagination.pageIndex}:${pagination.pageSize}` : "";
		}, () => table.resetCellSelection(true));
	}

	lastGrid.current = grid;

	const nodes = withGrid(grid, () => children.map((child) => (typeof child === "function" ? child() : child)));

	return nodes.length === 1 ? nodes[0] : nodes;
};

/** The bordered frame around the scroll area. `border` is accepted and ignored. */
export const DataGridContainer = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "border"]);

	return el("div", Object.assign({}, rest, {
		"data-slot": "data-grid",
		class: cn("relative w-full overflow-hidden", own.class)
	}), ...children);
};

// --- keyed lists over table-core objects ---------------------------------------

// qrp's list() wraps object items in a state proxy and rebinds a replaced
// item into the old one. Table-core rows, cells, headers and columns must
// stay raw (they memoize on themselves) and a replaced one must rebuild, as a
// React key change would. So the list runs over string keys carrying each
// object's identity, and the render looks the object up.
const identities = new WeakMap();
const identityCounter = { value: 0 };

const identityOf = (object) => {
	if(!identities.has(object)) {
		identityCounter.value += 1;
		identities.set(object, identityCounter.value);
	}

	return identities.get(object);
};

/**
 * React reorders keyed rows and cells and the focused control stays focused
 * (a pinned row's button, a dragged row's grip). qrp's list moves nodes with
 * insertBefore, which drops focus when it moves the focused node: an element
 * that had focus as a list updated, and is still in the document, gets it
 * back once the update is done.
 */
const keepFocusAcrossMove = () => {
	const focused = document.activeElement;

	if(!focused || focused === document.body) {
		return;
	}

	queueMicrotask(() => {
		if(focused.isConnected && (document.activeElement === document.body || document.activeElement === null)) {
			focused.focus({ preventScroll: true });
		}
	});
};

/**
 * `list()` for table-core objects: keyed by `keyOf(item)` plus the object's
 * identity, never proxied.
 */
const objectList = (source, keyOf, render, ownerOf = (item) => item) => {
	const byKey = new Map();

	return list(() => {
		byKey.clear();
		keepFocusAcrossMove();

		return source().map((item) => {
			const key = `${keyOf(item)}\u0000${identityOf(ownerOf(item))}`;

			byKey.set(key, item);

			return key;
		});
	}, (key) => key, (key) => render(byKey.get(key)));
};

// --- table geometry -----------------------------------------------------------

const headerCellSpacing = (dense) => (dense ? "px-2 h-8" : "px-3");
const bodyCellSpacing = (dense) => (dense ? "px-2 py-1.5" : "px-3 py-2");
const bodyCellTruncateWrap = (dense) => (dense ? "-mx-2 -my-1.5 truncate px-2 py-1.5" : "-mx-3 -my-2 truncate px-3 py-2");
const footerCellSpacing = (dense) => (dense ? "px-2 py-1.5" : "px-3 py-2");

const PINNED_EDGE_SHADOWS = "[&[data-pinned=end][data-last-col=end]]:shadow-[inset_calc(1px*var(--data-grid-dir,1))_0_0_0_var(--border)] [&[data-pinned=start][data-last-col=start]]:shadow-[inset_calc(-1px*var(--data-grid-dir,1))_0_0_0_var(--border)]";
const PINNED_BODY_CELL = "data-pinned:isolate data-pinned:bg-[color:var(--data-grid-surface,var(--data-grid-card-surface,var(--background)))]";

const px = (value) => (typeof value === "number" ? `${value}px` : value);

/**
 * Sticky offsets for a pinned column. Every key is always present ("" when
 * unset) so a reactive style clears what an earlier pin wrote.
 */
export const getPinningStyles = (column) => {
	const isPinned = column.getIsPinned();

	return {
		insetInlineStart: isPinned === "start" ? `${column.getStart("start")}px` : "",
		insetInlineEnd: isPinned === "end" ? `${column.getAfter("end")}px` : "",
		position: isPinned ? "sticky" : "",
		transform: isPinned ? "translateZ(0)" : "",
		contain: isPinned ? "paint" : "",
		width: px(column.getSize()),
		zIndex: isPinned ? "30" : "",
		backgroundClip: isPinned ? "padding-box" : ""
	};
};

const NO_PIN_STYLE = { insetInlineStart: "", insetInlineEnd: "", position: "", transform: "", contain: "", zIndex: "", backgroundClip: "" };

/** Indent contract for tree rows: `--data-grid-tree-padding`. */
export const getDataGridTreeIndentStyle = (row, indent = 20) => ({ "--data-grid-tree-padding": `${row.depth * indent}px` });

/** Nearest scroll-area viewport that belongs to this grid. */
export const getDataGridScrollAreaViewport = (node) => {
	const viewport = node.closest("[data-slot=\"scroll-area-viewport\"]");

	if(!viewport) {
		return null;
	}

	const container = node.closest("[data-slot=\"data-grid\"]");

	return container && !container.contains(viewport) ? null : viewport;
};

const fillMeasurementTarget = (node) => getDataGridScrollAreaViewport(node) || node.parentElement || node;

/** True for an event that reached this element only through a portal. */
const isPortalEvent = (event) => {
	const target = event.target;

	return !(target && typeof target.nodeType === "number" && event.currentTarget.contains(target));
};

export const hasDataGridTableRightPinnedColumns = (table) => ((table.atoms.columnPinning.get().end || []).length) > 0;

const hasFillColumn = (table) => table.getVisibleLeafColumns().some((column) => (column.columnDef.meta || {}).fillWidth);

const columnEdges = (table, columnId) => {
	const start = table.getStartVisibleLeafColumns();
	const center = table.getCenterVisibleLeafColumns();
	const end = table.getEndVisibleLeafColumns();
	const first = start[0] || center[0] || end[0];
	const last = end[end.length - 1] || center[center.length - 1] || start[start.length - 1];

	return { isFirst: Boolean(first) && first.id === columnId, isLast: Boolean(last) && last.id === columnId };
};

const orderedVisibleColumns = (table) => [...table.getStartVisibleLeafColumns(), ...table.getCenterVisibleLeafColumns(), ...table.getEndVisibleLeafColumns()];

/** The rows by pin section; without row pinning everything is center. */
export const getDataGridTableRowSections = (table, rowsPinnable) => {
	if(!rowsPinnable) {
		return { topRows: [], centerRows: table.getRowModel().rows, bottomRows: [] };
	}

	return { topRows: table.getTopRows(), centerRows: table.getCenterRows(), bottomRows: table.getBottomRows() };
};

/** Every rendered row with its pinned-section boundary ("top" / "bottom"). */
export const getDataGridTableResolvedRows = (table, rowsPinnable) => {
	const { topRows, centerRows, bottomRows } = getDataGridTableRowSections(table, rowsPinnable);

	return [
		...topRows.map((row, index) => ({ row, pinnedBoundary: index === topRows.length - 1 && (centerRows.length > 0 || bottomRows.length > 0) ? "top" : undefined })),
		...centerRows.map((row) => ({ row })),
		...bottomRows.map((row, index) => ({ row, pinnedBoundary: index === 0 && (centerRows.length > 0 || topRows.length > 0) ? "bottom" : undefined }))
	];
};

/** The flat header lists: the unpinned tree plus each pinning family's. */
const allFlatHeaders = (table) => [...table.getFlatHeaders(), ...table.getStartFlatHeaders(), ...table.getCenterFlatHeaders(), ...table.getEndFlatHeaders()];

/** The leaf columns under a header, in render order. */
const headerLeafColumns = (header) => {
	if(!header.subHeaders.length) {
		return [header.column];
	}

	const leaves = header.getLeafHeaders().filter((leaf) => !leaf.subHeaders.length).map((leaf) => leaf.column);

	return leaves.length ? leaves : [header.column];
};

/**
 * Header rows as the grid renders them: per pinning family, merged (rowSpan 0)
 * cells dropped, meta.headerColSpan covered cells folded into their owner.
 */
export const getDataGridTableMergedHeaderGroups = (table) => {
	const left = table.getStartHeaderGroups();
	const center = table.getCenterHeaderGroups();
	const right = table.getEndHeaderGroups();
	const count = Math.max(left.length, center.length, right.length);
	const spans = getDataGridHeaderSpans(table);
	const coveredHeaders = new Map();

	const rendered = (headers = []) => {
		const cells = headers.filter((header) => header.rowSpan !== 0);

		if(!spans.size) {
			return cells;
		}

		const out = [];
		let index = 0;

		while(index < cells.length) {
			const header = cells[index];
			const coveredColumns = header.column.columns.length ? undefined : spans.get(header.column.id);

			out.push(header);

			if(coveredColumns) {
				const covered = [];

				coveredColumns.every((coveredColumn) => {
					const next = cells[index + 1 + covered.length];

					if(!next || next.column.id !== coveredColumn.id || next.rowSpan !== header.rowSpan) {
						return false;
					}

					covered.push(next);

					return true;
				});

				if(covered.length) {
					coveredHeaders.set(header.id, covered);
					index += covered.length;
				}
			}

			index += 1;
		}

		return out;
	};

	return Array.from({ length: count }, (_, index) => {
		const leftGroup = left[index];
		const centerGroup = center[index];
		const rightGroup = right[index];

		return {
			id: [leftGroup && leftGroup.id, centerGroup && centerGroup.id, rightGroup && rightGroup.id].filter(Boolean).join(":") || `header-group-${index}`,
			headers: [...(leftGroup ? leftGroup.headers : []), ...(centerGroup ? centerGroup.headers : []), ...(rightGroup ? rightGroup.headers : [])],
			startHeaders: rendered(leftGroup && leftGroup.headers),
			centerHeaders: rendered(centerGroup && centerGroup.headers),
			endHeaders: rendered(rightGroup && rightGroup.headers),
			coveredHeaders
		};
	});
};

/** A span's handle drives its last covered leaf; end-pinned, the owner. */
export const getDataGridHeadCellResizeHeader = (header, coveredHeaders) => (coveredHeaders && coveredHeaders.length && header.column.getIsPinned() !== "end"
	? coveredHeaders[coveredHeaders.length - 1]
	: header);

/** The header cell's width variable; a span sums its covered leaves. */
export const getDataGridHeadCellSizeVar = (header, coveredHeaders = []) => {
	if(!coveredHeaders.length) {
		return `calc(var(--header-${header.id}-size) * 1px)`;
	}

	return `calc((${[header, ...coveredHeaders].map((spanned) => `var(--header-${spanned.id}-size)`).join(" + ")}) * 1px)`;
};

/** A placeholder heading a merged run renders its column's header. */
export const renderDataGridTableHeadCellContent = (header) => (header.isPlaceholder && header.rowSpan <= 1
	? null
	: flexRender(header.column.columnDef.header, header.getContext()));

/** Which edge of a leaf column's header draws a resting divider line. */
const headerLineEdge = (table, layout, column) => {
	if(!layout.columnsResizable || !column.getCanResize()) {
		return null;
	}

	const isPinned = column.getIsPinned();

	if(isPinned === "end") {
		return layout.columnsPinnable ? null : "start";
	}

	if(columnEdges(table, column.id).isLast) {
		return null;
	}

	if(isPinned) {
		return layout.columnsPinnable ? null : "end";
	}

	if(layout.cellBorder) {
		return null;
	}

	if(layout.columnsPinnable && column.getIsLastColumn("center") && hasDataGridTableRightPinnedColumns(table)) {
		return null;
	}

	return "end";
};

// --- column resizing ----------------------------------------------------------

const DEFAULT_COLUMN_RESIZE_MODE = "onEnd";

const resizeModeOf = (grid) => layoutOf(grid).columnsResizeMode || grid.table.options.columnResizeMode || DEFAULT_COLUMN_RESIZE_MODE;

const touchClientX = (list, identifier) => {
	const match = Array.from(list || []).find((touch) => touch.identifier === identifier);

	return match ? match.clientX : undefined;
};

const resizeClientX = (event, identifier) => {
	if("touches" in event) {
		if(typeof identifier === "number") {
			return touchClientX(event.touches, identifier) ?? touchClientX(event.changedTouches, identifier);
		}

		return (event.touches[0] || event.changedTouches[0] || {}).clientX;
	}

	return event.clientX;
};

/**
 * One column-resize drag session. "onEnd" mode writes the resize state
 * (the indicator follows it) and commits on release; live mode writes the
 * width variables straight onto the table element and commits on release.
 * Returns the session's teardown.
 */
const startColumnResize = (event, header, grid, live) => {
	const table = grid.table;
	const column = table.getColumn(header.column.id);

	if(!column || !column.getCanResize()) {
		return undefined;
	}

	const isTouch = "touches" in event;

	if(isTouch && event.touches.length > 1) {
		return undefined;
	}

	const ownerDocument = event.currentTarget.ownerDocument;
	const ownerWindow = ownerDocument.defaultView;
	const previousBodyCursor = ownerDocument.body.style.cursor;
	const previousDocumentCursor = ownerDocument.documentElement.style.cursor;
	const startSize = header.getSize();
	const touchIdentifier = isTouch && event.touches[0] ? event.touches[0].identifier : undefined;
	const dragStartClientX = resizeClientX(event, touchIdentifier);
	const headerCell = event.currentTarget.closest("th");
	const headerRect = headerCell ? headerCell.getBoundingClientRect() : null;
	const liveTable = live && headerCell ? headerCell.closest("table") : null;
	const liveViewport = liveTable ? liveTable.closest("[data-slot=\"data-grid-table-viewport\"]") : null;
	const liveViewportComputed = Boolean(liveViewport && liveViewport.style.width.startsWith("calc("));
	const liveContainerWidth = liveViewport ? fillMeasurementTarget(liveViewport).clientWidth : 0;
	const totalSizeStart = table.getTotalSize();
	const fillColumn = table.getVisibleLeafColumns().find((visible) => (visible.columnDef.meta || {}).fillWidth);
	const fillColumnId = fillColumn ? fillColumn.id : undefined;
	const leaves = headerLeafColumns(header);
	const resizeRtl = (table.options.columnResizeDirection === "rtl") !== (Boolean(leaves[0]) && leaves[0].getIsPinned() === "end");
	const edge = headerRect ? (resizeRtl ? headerRect.left : headerRect.right) : undefined;
	const startOffset = Number.isFinite(edge) ? edge : dragStartClientX;

	if(typeof dragStartClientX !== "number" || typeof startOffset !== "number") {
		return undefined;
	}

	ownerDocument.body.style.cursor = "col-resize";
	ownerDocument.documentElement.style.cursor = "col-resize";

	const columnSizingStart = leaves.map((leaf) => [leaf.id, leaf.getSize()]);
	const liveSpanningHeaders = liveTable
		? allFlatHeaders(table).filter((flat) => flat.subHeaders.length > 0).map((flat) => ({ id: flat.id, leaves: headerLeafColumns(flat).map((leaf) => [leaf.id, leaf.getSize()]) }))
		: [];
	const direction = resizeRtl ? -1 : 1;
	const bounds = columnSizingStart.reduce((acc, [columnId, size]) => {
		if(size <= 0) {
			return acc;
		}

		const leaf = table.getColumn(columnId);
		const minSize = leaf ? leaf.columnDef.minSize : undefined;
		const maxSize = leaf ? leaf.columnDef.maxSize : undefined;

		return {
			min: typeof minSize === "number" ? Math.max(acc.min, minSize / size - 1) : acc.min,
			max: typeof maxSize === "number" && Number.isFinite(maxSize) ? Math.min(acc.max, maxSize / size - 1) : acc.max
		};
	}, { min: -0.999999, max: Number.POSITIVE_INFINITY });

	const session = { lastClientX: dragStartClientX, ended: false, autoSizePreview: null, stops: [] };

	const updateOffset = (clientX, commit = false) => {
		if(typeof clientX !== "number") {
			return;
		}

		session.lastClientX = clientX;

		const deltaPercentage = Math.min(Math.max(((clientX - dragStartClientX) * direction) / startSize, bounds.min), bounds.max);
		const deltaOffset = deltaPercentage * startSize;
		const nextSizing = Object.fromEntries(columnSizingStart.map(([columnId, size]) => [columnId, Math.round(Math.max(size + size * deltaPercentage, 0) * 100) / 100]));

		if(liveTable) {
			const grown = columnSizingStart.reduce((sum, [columnId, size]) => sum + nextSizing[columnId] - size, 0);
			const setVars = (columnId, size) => {
				liveTable.style.setProperty(`--col-${columnId}-size`, columnId === fillColumnId ? `calc(${size} + var(--data-grid-fill, 0))` : String(size));
				liveTable.style.setProperty(`--header-${columnId}-size`, String(size));
			};

			columnSizingStart.forEach(([columnId]) => setVars(columnId, nextSizing[columnId]));

			const totalBefore = totalSizeStart + grown;
			const preview = grid.autoSize.preview(liveContainerWidth - totalBefore);

			session.autoSizePreview = preview && !(preview.columnId in nextSizing) ? preview : null;

			const totalSize = totalBefore + (session.autoSizePreview ? session.autoSizePreview.size - session.autoSizePreview.current : 0);

			if(session.autoSizePreview) {
				setVars(session.autoSizePreview.columnId, session.autoSizePreview.size);
			}

			liveSpanningHeaders.forEach((spanning) => {
				const size = spanning.leaves.reduce((sum, [columnId, start]) => {
					if(nextSizing[columnId] !== undefined) {
						return sum + nextSizing[columnId];
					}

					return sum + (session.autoSizePreview && session.autoSizePreview.columnId === columnId ? session.autoSizePreview.size : start);
				}, 0);

				liveTable.style.setProperty(`--header-${spanning.id}-size`, String(size));
			});

			const width = `calc(${totalSize}px + var(--data-grid-fill-size, 0px))`;

			liveTable.style.width = width;

			if(liveViewport) {
				if(liveViewportComputed) {
					liveViewport.style.width = width;
				}

				const fill = Math.max(0, liveContainerWidth - totalSize);

				liveViewport.style.setProperty("--data-grid-fill-size", `${fill}px`);
				liveViewport.style.setProperty("--data-grid-fill", String(fill));
			}
		} else {
			table.setColumnResizing((old) => Object.assign({}, old, {
				startOffset, startSize, deltaOffset, deltaPercentage, columnSizingStart, isResizingColumn: column.id
			}));
		}

		if(commit) {
			if(session.autoSizePreview) {
				nextSizing[session.autoSizePreview.columnId] = session.autoSizePreview.size;
				grid.autoSize.adopt(session.autoSizePreview.columnId, session.autoSizePreview.size);
			}

			table.setColumnSizing((old) => Object.assign({}, old, nextSizing));
		}
	};

	const endResize = (clientX) => {
		if(session.ended) {
			return;
		}

		session.ended = true;
		session.stops.forEach((stop) => stop());
		batch(() => {
			updateOffset(clientX, true);
			table.setColumnResizing((old) => Object.assign({}, old, {
				isResizingColumn: false, startOffset: null, startSize: null, deltaOffset: null, deltaPercentage: null, columnSizingStart: []
			}));
		});
		ownerDocument.body.style.cursor = previousBodyCursor;
		ownerDocument.documentElement.style.cursor = previousDocumentCursor;
	};

	const listen = (target, type, handler, options) => {
		target.addEventListener(type, handler, options);
		session.stops.push(() => target.removeEventListener(type, handler));
	};

	if(isTouch) {
		listen(ownerDocument, "touchmove", (move) => {
			if(move.cancelable) {
				move.preventDefault();
				move.stopPropagation();
			}

			updateOffset(resizeClientX(move, touchIdentifier));
		}, { passive: false });
		listen(ownerDocument, "touchend", (end) => {
			const clientX = typeof touchIdentifier === "number" ? touchClientX(end.changedTouches, touchIdentifier) : resizeClientX(end);

			if(typeof clientX !== "number") {
				return;
			}

			if(end.cancelable) {
				end.preventDefault();
				end.stopPropagation();
			}

			endResize(clientX);
		}, { passive: false });
		listen(ownerDocument, "touchcancel", () => endResize(session.lastClientX));
	} else {
		listen(ownerDocument, "mousemove", (move) => updateOffset(move.clientX), { passive: false });
		listen(ownerDocument, "mouseup", (up) => endResize(up.clientX), { passive: false });
	}

	if(ownerWindow) {
		listen(ownerWindow, "blur", () => endResize(session.lastClientX));
	}

	table.setColumnResizing((old) => Object.assign({}, old, {
		startOffset, startSize, deltaOffset: 0, deltaPercentage: 0, columnSizingStart, isResizingColumn: column.id
	}));

	return () => endResize(session.lastClientX);
};

/** The resize handle at a header's edge. */
export const DataGridTableHeadRowCellResize = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const header = props.header;
	const column = header.column;
	const leaves = headerLeafColumns(header);
	const session = { stop: undefined };
	const isOnEnd = () => resizeModeOf(grid) === "onEnd";

	onDispose(() => {
		if(session.stop) {
			session.stop();
		}
	});

	const start = (event) => {
		if(session.stop) {
			session.stop();
		}

		session.stop = startColumnResize(event, header, grid, !isOnEnd());
	};

	const className = () => {
		const isPinned = (leaves[0] || column).getIsPinned();
		const edgeColumn = (isPinned === "end" ? leaves[0] : leaves[leaves.length - 1]) || column;
		const isLast = columnEdges(table, edgeColumn.id).isLast;
		const hidesLastCenterLine = layout.columnsPinnable && edgeColumn.getIsLastColumn("center") && hasDataGridTableRightPinnedColumns(table);
		const onEnd = isOnEnd();
		const placement = (() => {
			if(isPinned === "end") {
				return cn("start-0 w-5 justify-start", layout.columnsPinnable ? "before:hidden" : "before:absolute before:inset-y-0 before:start-0 before:w-px before:bg-border");
			}

			if(isLast) {
				return "end-0 w-5 justify-end before:hidden";
			}

			if(isPinned) {
				return cn("end-0 w-5 justify-end", layout.columnsPinnable ? "before:hidden" : "before:absolute before:inset-y-0 before:end-0 before:w-px before:bg-border");
			}

			return cn("-end-2 w-5 justify-center", layout.cellBorder || hidesLastCenterLine ? "before:hidden" : "before:absolute before:inset-y-0 before:end-2 before:w-px before:bg-border");
		})();
		const resizing = (() => {
			if(!column.getIsResizing()) {
				return false;
			}

			if(onEnd) {
				return "opacity-100";
			}

			if(isLast && isPinned !== "end") {
				return "before:absolute before:end-0 before:block before:inset-y-0 before:w-0.5 before:bg-primary opacity-100";
			}

			if(isPinned) {
				return "before:block before:bg-primary before:w-0.5 opacity-100";
			}

			return cn("before:absolute before:inset-y-0 before:block before:w-0.5 before:bg-primary opacity-100", layout.cellBorder && !hidesLastCenterLine ? "before:end-[calc(--spacing(2)-1px)]" : "before:end-2");
		})();

		return cn("absolute top-0 h-full cursor-col-resize touch-none select-none z-10 flex", placement, resizing);
	};

	return el("span", {
		"data-slot": "data-grid-table-resize-handle",
		ondblclick: () => column.resetSize(),
		onmousedown: (event) => {
			if(event.button !== 0) {
				return;
			}

			event.preventDefault();
			event.stopPropagation();
			start(event);
		},
		ontouchstart: (event) => {
			event.preventDefault();
			event.stopPropagation();
			start(event);
		},
		class: className
	});
};

/** The vertical line following an "onEnd" resize drag. */
const DataGridTableResizeIndicator = (grid, holder) => {
	const table = grid.table;
	const resizing = () => (table.atoms.columnResizing ? table.atoms.columnResizing.get() : null);
	const isActive = () => Boolean(layoutOf(grid).columnsResizable && resizeModeOf(grid) === "onEnd" && resizing() && resizing().isResizingColumn);

	return when(isActive, () => {
		const line = el("div", { class: "bg-primary/85 absolute inset-y-0 left-0 w-px -translate-x-1/2" });
		const head = el("div", { class: "bg-primary rounded-b-sm absolute top-0 left-0 -translate-x-1/2 shadow-xs", style: { width: "5px" } });
		const indicator = el("div", {
			"aria-hidden": "true",
			"data-slot": "data-grid-table-resize-indicator",
			class: "pointer-events-none absolute inset-y-0 z-50"
		}, line, head);
		const cache = { key: false, value: 0 };

		effect(() => {
			const current = resizing();
			const columnId = current && current.isResizingColumn;

			if(!columnId) {
				return;
			}

			untracked(() => {
				const resizingHeader = table.getFlatHeaders().find((flat) => flat.column.id === columnId || flat.id === columnId);

				if(!resizingHeader) {
					return;
				}

				const flip = (table.options.columnResizeDirection === "rtl") !== (resizingHeader.column.getIsPinned() === "end") ? -1 : 1;
				const deltaOffset = (current.deltaOffset || 0) * flip;
				const viewportNode = holder.node;
				const root = viewportNode || indicator.closest("[data-slot=\"data-grid-table-viewport\"]");

				if(cache.key !== columnId || cache.value <= 0) {
					const thead = root ? root.querySelector("[data-slot=\"data-grid-table\"] thead") : null;

					cache.key = columnId;
					cache.value = thead ? thead.getBoundingClientRect().height : 0;
				}

				const spanOwner = [...getDataGridHeaderSpans(table)].find(([, covered]) => covered.some((leaf) => leaf.id === resizingHeader.column.id));
				const cell = root ? root.querySelector(`thead th[data-col-id="${CSS.escape(spanOwner ? spanOwner[0] : resizingHeader.column.id)}"]`) : null;
				const left = (() => {
					if(cell && root) {
						const rect = cell.getBoundingClientRect();

						return (flip === -1 ? rect.left : rect.right) - root.getBoundingClientRect().left;
					}

					if(typeof current.startOffset === "number" && viewportNode) {
						return current.startOffset - viewportNode.getBoundingClientRect().left;
					}

					return resizingHeader.getStart() + resizingHeader.getSize();
				})();

				indicator.style.left = `${left}px`;
				indicator.style.transform = `translateX(${deltaOffset}px)`;
				head.style.height = `${Math.max(cache.value, 6)}px`;
			});
		});

		return indicator;
	});
};

// --- table parts --------------------------------------------------------------

const fillWidthStyle = (table) => ({ width: hasFillColumn(table) ? "0px" : "var(--data-grid-fill-size, 0px)" });

const DataGridTableFillCol = (grid) => el("col", { "data-slot": "data-grid-table-fill-col", style: () => fillWidthStyle(grid.table) });

/** The filler strip's header cell (one per head, spanning every head row). */
export const DataGridTableFillHeadCell = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();

	if(!layoutOf(grid).columnsResizable) {
		return null;
	}

	return el("th", {
		"aria-hidden": "true",
		"data-slot": "data-grid-table-fill-head-cell",
		rowspan: () => {
			const span = read(props.rowSpan);

			return span && span > 1 ? String(span) : null;
		},
		style: () => fillWidthStyle(grid.table),
		class: cn("p-0", layoutOf(grid).headerBackground && "bg-muted")
	});
};

/** The filler strip's body cell. */
export const DataGridTableFillBodyCell = () => {
	const grid = useDataGrid();

	if(!layoutOf(grid).columnsResizable) {
		return null;
	}

	return el("td", { "aria-hidden": "true", "data-slot": "data-grid-table-fill-body-cell", style: () => fillWidthStyle(grid.table), class: "p-0" });
};

const DataGridTableFillFootCell = (grid) => (layoutOf(grid).columnsResizable
	? el("td", { "aria-hidden": "true", "data-slot": "data-grid-table-fill-foot-cell", style: () => fillWidthStyle(grid.table), class: "p-0" })
	: null);

/** The quick-create row, rendered when `onRowCreate` is set. */
export const DataGridTableAddRow = () => {
	const grid = useDataGrid();
	const layout = layoutOf(grid);

	if(!grid.props.onRowCreate) {
		return null;
	}

	return el("tr", {
		"data-slot": "data-grid-table-add-row",
		class: cn("hover:bg-muted/40 [thead+tbody_&:first-child]:border-t", classNamesOf(grid).rowCreate)
	}, el("td", {
		colspan: () => String(grid.table.getVisibleLeafColumns().length + (layout.columnsResizable ? 1 : 0)),
		class: "p-0"
	}, Button({
		type: "button",
		variant: "ghost",
		size: "sm",
		class: cn("text-muted-foreground flex w-full items-center justify-start rounded-none px-3", layout.dense ? "h-8 px-2" : "h-9"),
		onclick: (event) => {
			const button = event.currentTarget;
			const tableNode = button.closest("table");

			grid.props.onRowCreate();
			setTimeout(() => {
				if(!button.isConnected && tableNode && tableNode.isConnected && tableNode.tabIndex >= 0 && (document.activeElement === document.body || !document.activeElement)) {
					tableNode.focus();
				}
			}, 0);
		}
	}, PlusIcon({ class: "size-4", "aria-hidden": "true" }), () => (grid.props.rowCreateLabel !== undefined ? read(grid.props.rowCreateLabel) : grid.i18n.labels.rowCreate))));
};

const colStyle = (grid, column) => {
	const layout = layoutOf(grid);

	if(layout.columnsResizable) {
		return { width: `calc(var(--col-${column.id}-size) * 1px)` };
	}

	return layout.width === "fixed" ? { width: px(column.getSize()) } : { width: "" };
};

/** The column size variables a resizable table carries. */
const columnSizeVars = (table) => {
	const fill = table.getVisibleLeafColumns().find((column) => (column.columnDef.meta || {}).fillWidth);

	return allFlatHeaders(table).reduce((vars, header) => Object.assign(vars, {
		[`--header-${header.id}-size`]: String(header.getSize()),
		[`--col-${header.column.id}-size`]: fill && header.column.id === fill.id ? `calc(${header.column.getSize()} + var(--data-grid-fill, 0))` : String(header.column.getSize())
	}), {});
};

const FILL_COL = Object.freeze({ id: "__fill", fill: true });

/** The <table> with its colgroup; children are head, body and foot. */
export const DataGridTableBase = (...args) => {
	const { children } = parseArgs(args);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const cellSelectionOn = Boolean(layout.cellSelection && table.atoms.cellSelection);

	const cols = () => {
		const rightPinned = hasDataGridTableRightPinnedColumns(table);
		const fill = layout.columnsResizable ? [FILL_COL] : [];

		return [
			...table.getStartVisibleLeafColumns(),
			...table.getCenterVisibleLeafColumns(),
			...(rightPinned ? fill : []),
			...table.getEndVisibleLeafColumns(),
			...(rightPinned ? [] : fill)
		];
	};

	const node = el("table", {
		"data-slot": "data-grid-table",
		role: cellSelectionOn ? "grid" : null,
		"aria-multiselectable": cellSelectionOn && layout.cellSelectionMode !== "single" ? "true" : null,
		"aria-rowcount": cellSelectionOn ? () => String(Math.max(grid.recordCount, table.getRowsInDisplayOrder().length) + 1) : null,
		class: cn(
			"text-foreground caption-bottom text-left align-middle text-sm font-normal rtl:text-right",
			"in-data-[slot=card]:[--data-grid-card-surface:var(--card)]",
			"rtl:[--data-grid-dir:-1]",
			layout.columnsResizable ? "min-w-0" : "w-full min-w-full",
			layout.width === "auto" ? "table-auto" : "table-fixed",
			!layout.columnsDraggable && "border-separate border-spacing-0",
			classNamesOf(grid).base
		)
	}, el("colgroup", {}, objectList(cols, (column) => column.id, (column) => (column.fill
		? DataGridTableFillCol(grid)
		: el("col", { style: () => colStyle(grid, column) })))), ...children);

	if(layout.columnsResizable) {
		const applied = { keys: [] };

		effect(() => {
			const vars = columnSizeVars(table);
			const width = `calc(${table.getTotalSize()}px + var(--data-grid-fill-size, 0px))`;

			applied.keys.filter((key) => !(key in vars)).forEach((key) => node.style.removeProperty(key));
			Object.entries(vars).forEach(([key, value]) => node.style.setProperty(key, value));
			applied.keys = Object.keys(vars);
			node.style.width = width;
		});
	}

	return node;
};

/** Runs `fn` once `node` is in the document (it is built detached). */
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

/**
 * The box the table sits in. Under `columnsResizable` it tracks the free
 * space next to the table as `--data-grid-fill-size` (the filler strip).
 */
export const DataGridTableViewport = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ["class", "style", "ref"]);
	const grid = useDataGrid();
	const table = grid.table;
	const resizable = Boolean(layoutOf(grid).columnsResizable);
	const fill = { containerWidth: 0, applied: -1 };
	const holder = { node: null };

	const sync = () => {
		const node = holder.node;

		if(!node) {
			return;
		}

		const freeSpace = fill.containerWidth - untracked(() => table.getTotalSize());
		const width = Math.max(0, freeSpace);

		if(fill.applied !== width) {
			fill.applied = width;
			node.style.setProperty("--data-grid-fill-size", `${width}px`);
			node.style.setProperty("--data-grid-fill", String(width));
		}

		grid.autoSize.apply(freeSpace);
	};

	const node = el("div", {
		"data-slot": "data-grid-table-viewport",
		class: typeof own.class === "function" ? () => cn("relative min-w-full align-top", own.class()) : cn("relative min-w-full align-top", own.class),
		style: () => Object.assign(
			{ width: resizable ? `calc(${table.getTotalSize()}px + var(--data-grid-fill-size, 0px))` : "" },
			read(own.style) || {}
		)
	}, ...children, DataGridTableResizeIndicator(grid, holder));

	holder.node = node;

	if(resizable) {
		onConnected(node, () => {
			const target = fillMeasurementTarget(node);
			const measure = () => {
				fill.containerWidth = target.clientWidth;
				sync();
			};

			measure();

			if(typeof ResizeObserver !== "undefined") {
				const observer = new ResizeObserver(measure);

				observer.observe(target);
				onDispose(() => observer.disconnect());
			}

			effect(() => {
				table.getTotalSize();
				table.atoms.columnSizing.get();
				untracked(sync);
			});
		});
	}

	if(typeof own.ref === "function") {
		own.ref(node);
	}

	return node;
};

/** <thead>, sticky under `headerSticky`. */
export const DataGridTableHead = (...args) => {
	const { children } = parseArgs(args);
	const grid = useDataGrid();
	const names = classNamesOf(grid);
	const className = cn(names.header, layoutOf(grid).headerSticky && names.headerSticky);

	return el("thead", className ? { class: className } : {}, ...children);
};

/** A header <tr>. */
export const DataGridTableHeadRow = (...args) => {
	const { children } = parseArgs(args);
	const grid = useDataGrid();
	const layout = layoutOf(grid);
	const isMultiLevel = () => grid.table.getHeaderGroups().length > 1;

	return el("tr", {
		"aria-rowindex": layout.cellSelection ? "1" : null,
		class: () => cn(
			layout.headerBorder && "[&>th]:border-b",
			layout.cellBorder && !isMultiLevel() && "*:last:border-e-0",
			layout.stripped && "bg-transparent",
			layout.headerBackground === false && "bg-transparent",
			classNamesOf(grid).headerRow
		)
	}, ...children);
};

/**
 * A header <th>: sort state, pinning offsets and edges, spans, and the
 * group / merged-cell rules.
 *
 * @param {object} props
 * @param {object} props.header the TanStack header
 * @param {object[]} [props.coveredHeaders] headers this cell spans (meta.headerColSpan)
 */
export const DataGridTableHeadRowCell = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["header", "coveredHeaders", "dndStyle", "class"]);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const header = own.header;
	const column = header.column;
	const covered = () => read(own.coveredHeaders) || [];
	const isGroup = column.columns.length > 0;
	const isSpan = () => covered().length > 0;
	const leaves = () => (isSpan() ? [column, ...covered().map((entry) => entry.column)] : headerLeafColumns(header));
	const firstLeaf = () => leaves()[0] || column;
	const lastLeaf = () => leaves()[leaves().length - 1] || column;
	const colSpan = () => covered().reduce((sum, entry) => sum + entry.colSpan, header.colSpan);
	const size = () => covered().reduce((sum, entry) => sum + entry.getSize(), header.getSize());
	const isPinned = () => firstLeaf().getIsPinned();
	const isMultiLevel = () => table.getHeaderGroups().length > 1;
	const isBanded = () => header.rowSpan > 1 || (isMultiLevel() && header.subHeaders.length === 0);
	const hasColumnDividers = Boolean(layout.cellBorder || layout.columnsResizable);
	const resizeColumn = () => getDataGridHeadCellResizeHeader(header, covered()).column;
	const edges = () => ({ isFirst: columnEdges(table, firstLeaf().id).isFirst, isLast: columnEdges(table, lastLeaf().id).isLast });

	const groupLineEdge = () => {
		if(!isGroup || column.getCanResize()) {
			return null;
		}

		if(headerLineEdge(table, layout, lastLeaf()) === "end") {
			return "end";
		}

		return headerLineEdge(table, layout, firstLeaf()) === "start" ? "start" : null;
	};

	const style = () => {
		const pinned = isPinned();
		const base = { width: "", top: "" };
		const fixed = layout.width === "fixed" && !layout.columnsResizable ? { width: px(size()) } : {};
		const pinning = layout.columnsPinnable && column.getCanPin()
			? (isGroup || isSpan() ? Object.assign(getPinningStyles(pinned === "end" ? lastLeaf() : firstLeaf()), { width: px(size()) }) : getPinningStyles(column))
			: NO_PIN_STYLE;
		const sticky = layout.headerSticky && pinned ? { top: "0px" } : {};
		const resizable = layout.columnsResizable ? { width: getDataGridHeadCellSizeVar(header, covered()) } : {};

		return Object.assign(base, fixed, pinning, sticky, resizable, read(own.dndStyle) || {});
	};

	const className = () => {
		const pinned = isPinned();
		const edge = edges();
		const resizeCol = resizeColumn();

		return cn(
			"text-foreground relative h-10 text-left align-middle font-medium rtl:text-right [&:has([role=checkbox])]:pe-0",
			headerCellSpacing(layout.dense),
			isBanded() && "align-bottom",
			layout.headerBackground && "bg-muted",
			layout.cellBorder && "border-e",
			layout.cellBorder && isMultiLevel() && edge.isLast && "border-e-0",
			layout.cellBorder && layout.columnsResizable && (layout.columnsPinnable || !hasDataGridTableRightPinnedColumns(table)) && !pinned && lastLeaf().getIsLastColumn("center") && "border-e-0",
			isGroup && (hasColumnDividers ? "border-b" : "border-b-transparent"),
			layout.columnsResizable && resizeCol.getCanResize() && (pinned ? "overflow-hidden" : "overflow-visible"),
			layout.columnsResizable && resizeCol.getCanResize() && edge.isLast && pinned !== "end" && "pe-8",
			layout.columnsPinnable && column.getCanPin() && cn("data-pinned:bg-muted data-outer-pinned-col:bg-clip-padding data-pinned:isolate", PINNED_EDGE_SHADOWS),
			(column.columnDef.meta || {}).headerClassName,
			edge.isFirst || edge.isLast ? classNamesOf(grid).edgeCell : "",
			own.class
		);
	};

	const content = () => (isBanded()
		? el("div", {
			"data-slot": "data-grid-table-head-cell-band",
			class: cn("table w-full table-fixed", layout.dense
				? (layout.headerBorder ? "h-[calc(--spacing(8)-1px)]" : "h-8")
				: (layout.headerBorder ? "h-[calc(--spacing(10)-1px)]" : "h-10"))
		}, el("div", { class: "table-cell align-middle" }, ...children))
		: children);

	return el("th", Object.assign({}, rest, {
		scope: "col",
		colspan: () => (colSpan() > 1 ? String(colSpan()) : null),
		rowspan: header.rowSpan > 1 ? String(header.rowSpan) : null,
		"aria-sort": () => {
			const sorted = column.getIsSorted();

			if(sorted === "asc") {
				return "ascending";
			}

			if(sorted === "desc") {
				return "descending";
			}

			return column.getCanSort() ? "none" : null;
		},
		"aria-colindex": layout.cellSelection ? () => String(firstLeaf().getIndex() + 1) : null,
		"data-col-id": column.id,
		"data-header-id": header.id,
		"data-header-depth": header.headerGroup ? String(header.headerGroup.depth) : null,
		"data-group": isGroup ? "true" : null,
		"data-merged": header.rowSpan > 1 ? "true" : null,
		"data-span": () => (isSpan() ? String(colSpan()) : null),
		style,
		"data-pinned": () => isPinned() || null,
		"data-outer-pinned-col": () => {
			const pinned = isPinned();

			if(pinned === "start" && firstLeaf().getIsFirstColumn("start")) {
				return "start";
			}

			return pinned === "end" && lastLeaf().getIsLastColumn("end") ? "end" : null;
		},
		"data-last-col": () => {
			const pinned = isPinned();

			if(pinned === "start" && lastLeaf().getIsLastColumn("start")) {
				return "start";
			}

			return pinned === "end" && firstLeaf().getIsFirstColumn("end") ? "end" : null;
		},
		class: className
	}),
	// Header cells rebuild with their header objects, so the band is decided once.
	...(untracked(isBanded) ? [content()] : children),
	isGroup && !hasColumnDividers
		? el("span", {
			"aria-hidden": "true",
			"data-slot": "data-grid-table-head-group-rule",
			class: cn("bg-border pointer-events-none absolute h-px", layout.headerBorder ? "-bottom-px" : "bottom-0", layout.dense ? "inset-x-2" : "inset-x-3")
		})
		: null,
	when(groupLineEdge, (lineEdge) => el("span", {
		"aria-hidden": "true",
		"data-slot": "data-grid-table-head-divider",
		class: cn("bg-border pointer-events-none absolute inset-y-0 w-px", lineEdge === "end" ? "end-0" : "start-0")
	})));
};

/** The spacer <tbody> between head and body (striped / borderless rows). */
export const DataGridTableRowSpacer = () => el("tbody", { "aria-hidden": "true", class: "h-2", "data-slot": "data-grid-table-body-spacer" });

/** <tbody>. */
export const DataGridTableBody = (...args) => {
	const { children } = parseArgs(args);
	const grid = useDataGrid();
	const layout = layoutOf(grid);
	const className = cn(layout.rowRounded && "[&_td:first-child]:rounded-l-lg", layout.rowRounded && "[&_td:last-child]:rounded-r-lg", classNamesOf(grid).body);

	return el("tbody", Object.assign({ "data-slot": "data-grid-table-body" }, className ? { class: className } : {}), ...children);
};

/** <tfoot>. */
export const DataGridTableFoot = (...args) => {
	const { children } = parseArgs(args);
	const grid = useDataGrid();
	const className = cn(layoutOf(grid).rowBorder && "[&>tr:first-child>td]:border-t", classNamesOf(grid).footer);

	return el("tfoot", Object.assign({ "data-slot": "data-grid-table-foot" }, className ? { class: className } : {}), ...children);
};

/** A footer <tr>, closed by the filler strip's cell. */
export const DataGridTableFootRow = (...args) => {
	const { children } = parseArgs(args);
	const grid = useDataGrid();
	const layout = layoutOf(grid);

	return el("tr", {
		"data-slot": "data-grid-table-foot-row",
		class: () => cn(
			layout.footerBackground && "bg-muted/40 dark:bg-[color:var(--data-grid-surface,var(--data-grid-card-surface,var(--background)))]",
			layout.rowBorder && "[&:not(:last-child)>td]:border-b",
			layout.cellBorder && "*:last:border-e-0",
			layout.cellBorder && layout.columnsResizable && (layout.columnsPinnable || !hasDataGridTableRightPinnedColumns(grid.table)) && "[&>td:has(+td[data-slot=data-grid-table-fill-foot-cell])]:border-e-0"
		)
	}, ...children, DataGridTableFillFootCell(grid));
};

/** A footer cell. */
export const DataGridTableFootRowCell = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "colSpan"]);
	const grid = useDataGrid();
	const layout = layoutOf(grid);

	return el("td", Object.assign({}, rest, {
		colspan: own.colSpan !== undefined ? String(own.colSpan) : null,
		class: cn(
			"text-secondary-foreground/80 align-middle font-medium",
			footerCellSpacing(layout.dense),
			layout.footerBackground && "bg-muted/40 dark:bg-[color:var(--data-grid-surface,var(--data-grid-card-surface,var(--background)))]",
			layout.cellBorder && "border-e",
			own.class
		)
	}), ...children);
};

/** A loading-skeleton row. */
export const DataGridTableBodyRowSkeleton = (...args) => {
	const { children } = parseArgs(args);
	const grid = useDataGrid();
	const layout = layoutOf(grid);

	return el("tr", {
		class: cn(
			"hover:bg-muted/40 data-[state=selected]:bg-muted/50",
			grid.props.onRowClick && "cursor-pointer",
			!layout.stripped && layout.rowBorder && "border-border border-b [&:not(:last-child)>td]:border-b",
			layout.cellBorder && "*:last:border-e-0",
			layout.stripped && "odd:bg-muted/90 odd:hover:bg-muted hover:bg-transparent",
			classNamesOf(grid).bodyRow
		)
	}, ...children);
};

/** A loading-skeleton cell (pinning and sizing like a body cell). */
export const DataGridTableBodyRowSkeletonCell = (...args) => {
	const { props, children } = parseArgs(args);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const column = props.column;

	return el("td", {
		style: () => Object.assign(
			layout.columnsPinnable && column.getCanPin() ? getPinningStyles(column) : {},
			layout.columnsResizable ? { width: `calc(var(--col-${column.id}-size) * 1px)` } : {}
		),
		"data-pinned": () => column.getIsPinned() || null,
		"data-last-col": () => lastColAttr(column),
		class: () => {
			const edges = columnEdges(table, column.id);

			return cn(
				"align-middle",
				bodyCellSpacing(layout.dense),
				layout.cellBorder && "border-e",
				layout.cellBorder && layout.columnsResizable && (layout.columnsPinnable || !hasDataGridTableRightPinnedColumns(table)) && !column.getIsPinned() && column.getIsLastColumn("center") && "border-e-0",
				layout.columnsResizable && column.getCanResize() && "truncate",
				(column.columnDef.meta || {}).cellClassName,
				layout.columnsPinnable && column.getCanPin() && `${PINNED_BODY_CELL} ${PINNED_EDGE_SHADOWS}`,
				edges.isFirst || edges.isLast ? classNamesOf(grid).edgeCell : ""
			);
		}
	}, ...children);
};

const lastColAttr = (column) => {
	const pinned = column.getIsPinned();

	if(pinned === "start" && column.getIsLastColumn("start")) {
		return "start";
	}

	return pinned === "end" && column.getIsFirstColumn("end") ? "end" : null;
};

const BODY_ROW_BORDER = "[&:not(:last-child)>td]:border-b";

/**
 * A body <tr>.
 *
 * @param {object} props
 * @param {object} props.row the TanStack row
 * @param {string|Function} [props.pinnedBoundary] "top" | "bottom" (thunk ok)
 * @param {number|Function} [props.dataIndex] virtual index (thunk ok)
 */
export const DataGridTableBodyRow = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["row", "pinnedBoundary", "dataIndex", "dndStyle", "dndDragging", "ref", "class"]);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const row = own.row;
	const rowStatus = () => (grid.props.getRowStatus ? grid.props.getRowStatus(row.original) : undefined);

	const className = () => {
		const status = rowStatus();
		const boundary = read(own.pinnedBoundary);
		const dataIndex = read(own.dataIndex);
		const isRowPinned = row.getIsPinned();
		const names = classNamesOf(grid);

		return cn(
			"hover:bg-muted/40 data-[state=selected]:bg-muted/50",
			layout.columnsPinnable && "hover:[&>td[data-pinned]]:bg-[color-mix(in_oklab,var(--muted)_40%,var(--data-grid-surface,var(--data-grid-card-surface,var(--background))))] data-[state=selected]:[&>td[data-pinned]]:bg-[color-mix(in_oklab,var(--muted)_50%,var(--data-grid-surface,var(--data-grid-card-surface,var(--background))))]",
			grid.props.onRowClick && "cursor-pointer",
			grid.props.getRowStatus && "data-[row-status=deleted]:bg-destructive/5 data-[row-status=deleted]:opacity-60 data-[row-status=dirty]:bg-amber-500/5 data-[row-status=new]:bg-green-500/5 data-[row-status=deleted]:[&_td]:line-through",
			grid.props.getRowStatus && layout.columnsPinnable && "data-[row-status=deleted]:[&>td[data-pinned]]:bg-[color-mix(in_oklab,var(--destructive)_5%,var(--data-grid-surface,var(--data-grid-card-surface,var(--background))))] data-[row-status=dirty]:[&>td[data-pinned]]:bg-[color-mix(in_oklab,var(--color-amber-500)_5%,var(--data-grid-surface,var(--data-grid-card-surface,var(--background))))] data-[row-status=new]:[&>td[data-pinned]]:bg-[color-mix(in_oklab,var(--color-green-500)_5%,var(--data-grid-surface,var(--data-grid-card-surface,var(--background))))]",
			status === "new" && names.rowNew,
			status === "dirty" && names.rowDirty,
			status === "deleted" && names.rowDeleted,
			!layout.stripped && layout.rowBorder && BODY_ROW_BORDER,
			layout.cellBorder && `*:last:border-e-0 ${BODY_ROW_BORDER}`,
			layout.stripped && (typeof dataIndex === "number"
				? cn("hover:bg-transparent", dataIndex % 2 === 0 && "bg-muted/90 hover:bg-muted")
				: "odd:bg-muted/90 odd:hover:bg-muted hover:bg-transparent"),
			layout.rowsPinnable && isRowPinned && "bg-muted/30 hover:bg-muted/50",
			boundary === "top" && "[&>td]:shadow-[0_2px_0_rgba(0,0,0,0.03)] dark:[&>td]:shadow-[0_2px_0_rgba(255,255,255,0.06)]",
			boundary === "bottom" && "[&>td]:shadow-[0_-2px_0_rgba(0,0,0,0.03)] dark:[&>td]:shadow-[0_-2px_0_rgba(255,255,255,0.06)]",
			layout.rowsPinnable && isRowPinned && names.rowPinned,
			names.bodyRow,
			read(own.class)
		);
	};

	const node = el("tr", Object.assign({}, rest, {
		style: () => Object.assign({ transform: "", transition: "", opacity: "", position: "", zIndex: "" }, read(own.dndStyle) || {}),
		"data-state": () => (passedOption(table, "enableRowSelection") && row.getIsSelected() ? "selected" : null),
		"data-index": () => {
			const index = read(own.dataIndex);

			return typeof index === "number" ? String(index) : null;
		},
		"data-row-id": row.id,
		"data-depth": row.depth ? String(row.depth) : null,
		"data-row-pinned": () => row.getIsPinned() || null,
		"data-row-pinned-boundary": () => read(own.pinnedBoundary) || null,
		"data-row-status": () => rowStatus() || null,
		"data-dragging": () => (read(own.dndDragging) ? "true" : null),
		"aria-rowindex": layout.cellSelection ? String(row.index + 2) : null,
		onclick: (event) => {
			if(isPortalEvent(event)) {
				return;
			}

			if(grid.props.onRowClick) {
				grid.props.onRowClick(row.original);
			}
		},
		class: className
	}), ...children);

	if(typeof own.ref === "function") {
		own.ref(node);
	}

	return node;
};

/** The detail row under an expanded row (`meta.expandedContent`). */
export const DataGridTableBodyRowExpandded = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const layout = layoutOf(grid);
	const row = props.row;
	const owner = grid.table.getAllColumns().find((column) => (column.columnDef.meta || {}).expandedContent);

	if(!owner) {
		return null;
	}

	return el("tr", layout.rowBorder ? { class: BODY_ROW_BORDER } : {}, el("td", {
		colspan: () => String(orderedVisibleCells(row).length + (layout.columnsResizable ? 1 : 0))
	}, owner.columnDef.meta.expandedContent(row.original)));
};

const orderedVisibleCells = (row) => [...row.getStartVisibleCells(), ...row.getCenterVisibleCells(), ...row.getEndVisibleCells()];

/** Interactive descendants keep their own mousedown semantics under cell selection. */
const isCellInteractiveTarget = (target) => target instanceof Element && target.closest("button, a, input, select, textarea, [contenteditable], [role=\"checkbox\"], [data-cell-interactive], [data-slot=\"data-grid-table-row-expand\"], [data-slot=\"data-grid-cell-fill-handle\"]") !== null;

const SELECTION_ATTRS = ["aria-selected", "data-col-id", "data-cell-selected", "data-cell-focused", "data-cell-edge-top", "data-cell-edge-right", "data-cell-edge-bottom", "data-cell-edge-left"];

/**
 * A body <td>: pinning, sizing, CRUD marks and, under `cellSelection`, the
 * spreadsheet selection contract.
 *
 * @param {object} props
 * @param {object} props.cell the TanStack cell
 * @param {number|Function} [props.columnIndex] center index under column virtualization
 */
export const DataGridTableBodyRowCell = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["cell", "columnIndex", "dndStyle", "class"]);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const cell = own.cell;
	const column = cell.column;
	const row = cell.row;
	const cellSelectionOn = Boolean(layout.cellSelection && table.atoms.cellSelection);
	const rangeSelectionOn = cellSelectionOn && layout.cellSelectionMode !== "single";
	const selection = cellSelectionOn ? () => getDataGridCellSelectionCellAttrs(cell) : null;

	const selectionProps = selection
		? Object.fromEntries(SELECTION_ATTRS.map((name) => [name, () => {
			const value = selection()[name];

			if(value === undefined || value === false && name !== "aria-selected") {
				return null;
			}

			return value === true ? (name === "aria-selected" ? "true" : "true") : String(value);
		}]))
		: {};

	const onmousedown = selection
		? (event) => {
			if(event.button !== 0 || isPortalEvent(event)) {
				return;
			}

			if(isCellInteractiveTarget(event.target)) {
				if(rangeSelectionOn && (event.shiftKey || event.metaKey || event.ctrlKey) && cell.getCanSelect()) {
					event.preventDefault();
					cell.getSelectionStartHandler()(event);

					return;
				}

				if(cell.getCanSelect()) {
					if(rangeSelectionOn) {
						cell.getSelectionStartHandler()(event);
					} else {
						table.setFocusedCell(row.id, column.id);
					}
				}

				return;
			}

			if(!rangeSelectionOn) {
				if(cell.getCanSelect()) {
					table.setFocusedCell(row.id, column.id);
				}

				return;
			}

			cell.getSelectionStartHandler()(event);
		}
		: null;

	const className = () => {
		const isPinned = column.getIsPinned();
		const edges = columnEdges(table, column.id);

		return cn(
			"align-middle",
			bodyCellSpacing(layout.dense),
			grid.props.getCellStatus && "data-[cell-status=invalid]:after:border-t-destructive data-[cell-status]:relative data-[cell-status]:after:absolute data-[cell-status]:after:end-0 data-[cell-status]:after:top-0 data-[cell-status]:after:size-0 data-[cell-status]:after:border-s-[5px] data-[cell-status]:after:border-t-[5px] data-[cell-status]:after:border-s-transparent data-[cell-status]:after:content-[''] data-[cell-status=dirty]:after:border-t-amber-500",
			layout.cellBorder && "border-e",
			layout.cellBorder && layout.columnsResizable && (layout.columnsPinnable || !hasDataGridTableRightPinnedColumns(table)) && !isPinned && column.getIsLastColumn("center") && "border-e-0",
			layout.columnsResizable && column.getCanResize() && !cellSelectionOn && "truncate",
			(column.columnDef.meta || {}).cellClassName,
			layout.columnsPinnable && column.getCanPin() && cn(
				PINNED_BODY_CELL,
				"[&[data-pinned=start][data-last-col=start]]:shadow-[inset_calc(-1px*var(--data-grid-dir,1))_0_0_0_var(--border)]",
				"[&[data-pinned=end][data-last-col=end]]:shadow-[inset_calc(1px*var(--data-grid-dir,1))_0_0_0_var(--border)]"
			),
			edges.isFirst || edges.isLast ? classNamesOf(grid).edgeCell : "",
			selection && dataGridCellSelectionCellClasses,
			own.class
		);
	};

	const body = cellSelectionOn && layout.columnsResizable && column.getCanResize()
		? [el("div", { class: bodyCellTruncateWrap(layout.dense) }, ...children)]
		: children;

	const fillHandle = layout.cellFillHandle && selection
		? when(() => {
			const attrs = selection();

			return Boolean(attrs["data-cell-edge-bottom"] && attrs["data-cell-edge-right"]);
		}, () => el("span", {
			"data-slot": "data-grid-cell-fill-handle",
			class: cn(
				"absolute z-10 cursor-crosshair in-data-[cell-editing]:hidden in-data-[cell-selecting]:hidden",
				layout.cellFillHandleVariant === "ring"
					? "border-primary bg-background -end-[5px] -bottom-[5px] size-[11px] rounded-full border-2 in-[td:has(+[data-slot=data-grid-table-fill-body-cell]+td[data-pinned])]:end-0 in-[td:has(+[data-slot=data-grid-table-fill-body-cell]:last-child)]:end-0 in-[td:has(+td[data-pinned])]:end-0 in-[td:last-child]:end-0 in-[tr:last-child]:bottom-0"
					: layout.cellFillHandleVariant === "square"
						? "bg-primary end-0 bottom-0 size-[5px]"
						: "bg-primary border-background end-0 bottom-0 size-[9px] rounded-full border",
				classNamesOf(grid).cellFillHandle
			)
		}))
		: null;

	return el("td", Object.assign({}, rest, {
		id: cellSelectionOn ? `${grid.gridId}c-${toDataGridDomId(row.id)}-${toDataGridDomId(column.id)}` : null,
		"aria-colindex": cellSelectionOn ? () => String(column.getIndex() + 1) : null,
		style: () => Object.assign(
			{ width: "" },
			layout.columnsPinnable && column.getCanPin() ? getPinningStyles(column) : NO_PIN_STYLE,
			cellSelectionOn ? { contain: "" } : {},
			layout.columnsResizable ? { width: `calc(var(--col-${column.id}-size) * 1px)` } : {},
			read(own.dndStyle) || {}
		),
		"data-pinned": () => column.getIsPinned() || null,
		"data-last-col": () => lastColAttr(column),
		"data-cell-status": grid.props.getCellStatus ? () => grid.props.getCellStatus(row.original, column.id) || null : null,
		"data-column-index": () => {
			const index = read(own.columnIndex);

			return typeof index === "number" ? String(index) : null;
		},
		onmousedown,
		onmouseenter: rangeSelectionOn
			? (event) => {
				if(!isPortalEvent(event)) {
					cell.getSelectionExtendHandler()(event);
				}
			}
			: null,
		class: className
	}, selectionProps), ...body, fillHandle);
};

const cellContent = (grid, cell) => renderIn(grid, () => {
	const def = cell.column.columnDef;

	if(cell.getIsAggregated && cell.getIsAggregated()) {
		return flexRender(def.aggregatedCell ?? def.cell, cell.getContext());
	}

	if(cell.getIsPlaceholder && cell.getIsPlaceholder()) {
		return null;
	}

	return flexRender(def.cell, cell.getContext());
});

const SPACER_START = "__col-spacer-start";
const SPACER_END = "__col-spacer-end";
const FILL_CELL = "__fill";

/**
 * A body row with its cells (and its expanded detail row). Under a column
 * window only the windowed center cells render, each flank folded into one
 * colSpan spacer.
 *
 * @param {object} props
 * @param {object} props.row
 * @param {string|Function} [props.pinnedBoundary]
 * @param {number|Function} [props.rowIndex] virtual index (data-index)
 * @param {Function} [props.centerWindow] () => { start, end } | undefined
 */
export const DataGridTableRenderedRow = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const row = props.row;
	const windowOf = () => read(props.centerWindow);
	const markers = {
		[SPACER_START]: Object.freeze({ id: SPACER_START, marker: "start" }),
		[SPACER_END]: Object.freeze({ id: SPACER_END, marker: "end" }),
		[FILL_CELL]: Object.freeze({ id: FILL_CELL, marker: "fill" })
	};

	const items = () => {
		const center = row.getCenterVisibleCells();
		const win = windowOf();
		const windowed = win ? center.slice(win.start, win.end + 1) : center;
		const leading = win ? win.start : 0;
		const trailing = win ? Math.max(0, center.length - 1 - win.end) : 0;
		const rightPinned = hasDataGridTableRightPinnedColumns(table);
		const fill = layout.columnsResizable ? [markers[FILL_CELL]] : [];

		return [
			...row.getStartVisibleCells(),
			...(leading > 0 ? [markers[SPACER_START]] : []),
			...windowed,
			...(trailing > 0 ? [markers[SPACER_END]] : []),
			...(rightPinned ? fill : []),
			...row.getEndVisibleCells(),
			...(rightPinned ? [] : fill)
		];
	};

	const renderItem = (item) => withGrid(grid, () => {
		if(item.marker === "fill") {
			return DataGridTableFillBodyCell();
		}

		if(item.marker) {
			return el("td", {
				"aria-hidden": "true",
				"data-col-spacer": item.marker,
				colspan: () => {
					const win = windowOf();
					const count = row.getCenterVisibleCells().length;

					return String(item.marker === "start" ? (win ? win.start : 0) : Math.max(0, count - 1 - (win ? win.end : count - 1)));
				}
			});
		}

		const isCenter = !item.column.getIsPinned();

		return DataGridTableBodyRowCell({
			cell: item,
			columnIndex: isCenter ? () => (windowOf() ? row.getCenterVisibleCells().indexOf(item) : undefined) : undefined
		}, cellContent(grid, item));
	});

	const tr = DataGridTableBodyRow({
		row,
		pinnedBoundary: props.pinnedBoundary,
		dataIndex: props.rowIndex,
		ref: props.rowRef
	}, objectList(items, cellKey, renderItem));

	return [tr, when(() => row.getIsExpanded(), () => withGrid(grid, () => DataGridTableBodyRowExpandded({ row })))];
};

/** The "no data" row. */
export const DataGridTableEmpty = () => {
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const message = el("div", { "data-slot": "data-grid-table-empty", class: "sticky start-0" },
		() => (grid.props.emptyMessage ? read(grid.props.emptyMessage) : grid.i18n.labels.empty));

	onConnected(message, () => {
		const viewport = getDataGridScrollAreaViewport(message) || ((message.closest("[data-slot=\"data-grid-table-viewport\"]") || {}).parentElement);

		if(!viewport || typeof ResizeObserver === "undefined") {
			return;
		}

		const measure = () => {
			message.style.width = viewport.scrollWidth > viewport.clientWidth + 0.5 ? `${viewport.clientWidth}px` : "";
		};
		const observer = new ResizeObserver(measure);

		measure();
		observer.observe(viewport);

		if(message.closest("table")) {
			observer.observe(message.closest("table"));
		}

		onDispose(() => observer.disconnect());
	});

	return el("tr", {}, el("td", {
		colspan: () => String(Math.max(orderedVisibleColumns(table).length + (layout.columnsResizable ? 1 : 0), 1)),
		class: "text-muted-foreground py-6 text-center text-sm"
	}, message));
};

/** The centered "Loading..." overlay. */
export const DataGridTableLoader = () => {
	const grid = useDataGrid();

	return el("div", { class: "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" },
		el("div", { class: "text-muted-foreground bg-card rounded-lg flex items-center gap-2 border px-4 py-2 text-sm leading-none font-medium" },
			Spinner({ class: "size-5 opacity-60" }),
			() => (grid.props.loadingMessage ? read(grid.props.loadingMessage) : grid.i18n.labels.loading)));
};

/** Pin / unpin a row to the top. */
export const DataGridTableRowPin = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const row = props.row;
	const pinned = () => Boolean(row.getIsPinned());

	return el("button", {
		type: "button",
		"aria-label": () => (pinned() ? grid.i18n.labels.unpinRow : grid.i18n.labels.pinRow),
		onclick: (event) => {
			event.stopPropagation();
			row.pin(pinned() ? false : "top");
		},
		class: () => cn("text-muted-foreground hover:text-foreground rounded-md inline-flex size-7 items-center justify-center transition-colors", pinned() && "text-primary hover:text-primary/80")
	}, when(pinned,
		() => el("svg", { xmlns: "http://www.w3.org/2000/svg", width: "16", height: "16", viewBox: "0 0 24 24", fill: "currentColor", stroke: "none" },
			el("path", { d: "M16 2l4.585 4.586-2.122 2.121L17.05 7.293l-3.535 3.536 1.413 5.658-2.12 2.121-4.244-4.243L4.322 18.6l-1.414-1.41 4.242-4.244-4.243-4.243 2.122-2.121 5.656 1.414 3.536-3.536-1.414-1.414z" })),
		() => el("svg", { xmlns: "http://www.w3.org/2000/svg", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", "stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round" },
			el("line", { x1: "12", y1: "17", x2: "12", y2: "22" }),
			el("path", { d: "M5 17h14v-1.76a2 2 0 00-1.11-1.79l-1.78-.9A2 2 0 0115 10.76V6h1a2 2 0 000-4H8a2 2 0 000 4h1v4.76a2 2 0 01-1.11 1.79l-1.78.9A2 2 0 005 15.24z" }))));
};

/** The row-selection checkbox. */
export const DataGridTableRowSelect = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const row = props.row;

	return Checkbox({
		id: uid("data-grid-row-select"),
		checked: () => {
			if(row.getIsSelected()) {
				return true;
			}

			return row.getIsSomeSelected() ? "indeterminate" : false;
		},
		onCheckedChange: (value) => row.toggleSelected(Boolean(value)),
		onclick: (event) => event.stopPropagation(),
		"aria-label": () => grid.i18n.labels.selectRow,
		class: "align-[inherit]"
	});
};

/** The select-all-on-page checkbox. */
export const DataGridTableRowSelectAll = () => {
	const grid = useDataGrid();
	const table = grid.table;

	return Checkbox({
		id: uid("data-grid-select-all"),
		checked: () => {
			const all = table.getIsAllPageRowsSelected();

			if(all) {
				return true;
			}

			return table.getIsSomePageRowsSelected() ? "indeterminate" : false;
		},
		disabled: () => grid.isLoading || grid.recordCount === 0,
		onCheckedChange: (value) => table.toggleAllPageRowsSelected(Boolean(value)),
		"aria-label": () => grid.i18n.labels.selectAll,
		class: "align-[inherit]"
	});
};

/** The tree-row expand toggle, indented by depth. */
export const DataGridTableRowExpand = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ["row", "indent", "class"]);
	const grid = useDataGrid();
	const row = own.row;
	const expanded = () => row.getIsExpanded();
	const style = getDataGridTreeIndentStyle(row, own.indent === undefined ? 20 : own.indent);

	return el("span", {
		"data-slot": "data-grid-table-row-expand",
		style,
		class: cn("inline-flex shrink-0 items-center ps-(--data-grid-tree-padding) align-middle", own.class)
	}, row.getCanExpand()
		? el("button", {
			type: "button",
			"aria-expanded": () => String(expanded()),
			"aria-label": () => (expanded() ? grid.i18n.labels.collapseRow : grid.i18n.labels.expandRow),
			onclick: (event) => {
				event.stopPropagation();
				row.toggleExpanded();
			},
			class: cn("text-muted-foreground hover:text-foreground rounded-md inline-flex items-center justify-center transition-colors", layoutOf(grid).dense ? "size-6" : "size-7")
		}, ...(children.length ? children : [el("svg", {
			xmlns: "http://www.w3.org/2000/svg", width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
			"stroke-width": "2", "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true",
			class: "transition-transform duration-200 in-aria-[expanded=false]:-rotate-90 rtl:in-aria-[expanded=false]:rotate-90"
		}, el("path", { d: "m6 9 6 6 6-6" }))]))
		: el("span", { "aria-hidden": "true", class: "w-2 shrink-0" }));
};

// --- head and body assembly -----------------------------------------------------

const FILL_HEAD = Object.freeze({ id: "__fill-head", marker: "fill" });
const HEAD_SPACER_START = Object.freeze({ id: "__col-spacer-start", marker: "start" });
const HEAD_SPACER_END = Object.freeze({ id: "__col-spacer-end", marker: "end" });

/**
 * The <thead> rows. `centerWindow` (a thunk) windows the center headers the
 * way the virtual body windows its cells.
 */
const renderHead = (grid, centerWindow) => {
	const table = grid.table;
	const layout = layoutOf(grid);
	const groups = () => getDataGridTableMergedHeaderGroups(table);
	const windowOf = () => (centerWindow ? centerWindow() : undefined);

	const items = (index) => {
		const all = groups();
		const group = all[index];

		if(!group) {
			return [];
		}

		const rightPinned = hasDataGridTableRightPinnedColumns(table);
		const fill = layout.columnsResizable && index === 0 ? [FILL_HEAD] : [];
		const win = windowOf();
		const centerCount = table.getCenterVisibleLeafColumns().length;
		const center = win
			? [
				...(win.start > 0 ? [HEAD_SPACER_START] : []),
				...group.centerHeaders.slice(win.start, win.end + 1),
				...(centerCount - 1 - win.end > 0 ? [HEAD_SPACER_END] : [])
			]
			: group.centerHeaders;

		return [...group.startHeaders, ...center, ...(rightPinned ? fill : []), ...group.endHeaders, ...(rightPinned ? [] : fill)];
	};

	const renderItem = (index) => (item) => withGrid(grid, () => {
		if(item.marker === "fill") {
			return DataGridTableFillHeadCell({ rowSpan: () => groups().length });
		}

		if(item.marker) {
			return el("th", {
				"aria-hidden": "true",
				"data-col-spacer": item.marker,
				colspan: () => {
					const win = windowOf();
					const count = table.getCenterVisibleLeafColumns().length;

					return String(item.marker === "start" ? (win ? win.start : 0) : Math.max(0, count - 1 - (win ? win.end : count - 1)));
				},
				class: "p-0"
			});
		}

		const covered = untracked(() => {
			const group = groups()[index];

			return group ? group.coveredHeaders.get(item.id) : undefined;
		});
		const resizeHeader = getDataGridHeadCellResizeHeader(item, covered);

		return DataGridTableHeadRowCell({ header: item, coveredHeaders: covered },
			renderDataGridTableHeadCellContent(item),
			layout.columnsResizable && resizeHeader.column.getCanResize() ? DataGridTableHeadRowCellResize({ header: resizeHeader }) : null);
	});

	return DataGridTableHead(list(() => groups().map((_, index) => index), (index) => index,
		(index) => withGrid(grid, () => DataGridTableHeadRow(objectList(() => items(index), headKey, renderItem(index),
			// A header cell lives as long as its column, as React keeps a th
			// keyed by header id: reordering and pinning move it, not rebuild it.
			(item) => item.column || item)))));
};

// ReUI renders a head row as two keyed lists, start + center headers and the
// end-pinned ones, so React remounts a header that crosses into or out of
// the end group (its menu trigger loses focus); body cells sit in three
// lists (start, center, end). The keys carry the group the same way.
const headKey = (item) => (item.column && item.column.getIsPinned() === "end" ? `${item.id}\u0001end` : item.id);
const cellKey = (item) => (item.column ? `${item.id}\u0001${item.column.getIsPinned() || "center"}` : item.id);

/** Skeleton rows while loading (one per page row). */
const renderSkeletons = (grid, size, rightPinned, start, center, end) => {
	const fill = () => (layoutOf(grid).columnsResizable ? DataGridTableFillBodyCell() : null);
	// meta.skeleton is one node (React clones an element per render) or a
	// thunk: every skeleton row needs its own copy.
	const content = (column) => {
		const value = (column.columnDef.meta || {}).skeleton;

		if(value instanceof Node) {
			return value.cloneNode(true);
		}

		return typeof value === "function" ? value() : value;
	};
	const skeleton = (column) => DataGridTableBodyRowSkeletonCell({ column }, content(column));
	const cells = () => [
		...[...start, ...center].map(skeleton),
		rightPinned ? fill() : null,
		...end.map(skeleton),
		rightPinned ? null : fill()
	];

	return Array.from({ length: size }, () => DataGridTableBodyRowSkeleton(...cells()));
};

/** Skeleton rows while loading (one per page row), rebuilt with the page size and columns. */
const renderSkeletonRows = (grid) => {
	const table = grid.table;

	// Keyed on what shapes the rows: page size, pinning and the column set.
	const shape = () => [
		table.atoms.pagination.get().pageSize,
		hasDataGridTableRightPinnedColumns(table),
		...[table.getStartVisibleLeafColumns(), table.getCenterVisibleLeafColumns(), table.getEndVisibleLeafColumns()].map((family) => family.map((column) => column.id).join(","))
	].join("|");

	return when(shape, () => withGrid(grid, () => renderSkeletons(grid,
		table.atoms.pagination.get().pageSize,
		hasDataGridTableRightPinnedColumns(table),
		table.getStartVisibleLeafColumns(),
		table.getCenterVisibleLeafColumns(),
		table.getEndVisibleLeafColumns())));
};

const SPINNER_PATH = "M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z";

const renderSpinnerRow = (grid) => el("tr", {}, el("td", {
	colspan: () => String(orderedVisibleColumns(grid.table).length + (layoutOf(grid).columnsResizable ? 1 : 0)),
	class: "p-8"
}, el("div", { class: "flex items-center justify-center" },
	el("svg", { class: "text-muted-foreground mr-3 -ml-1 h-5 w-5 animate-spin", xmlns: "http://www.w3.org/2000/svg", fill: "none", viewBox: "0 0 24 24" },
		el("circle", { class: "opacity-25", cx: "12", cy: "12", r: "10", stroke: "currentColor", "stroke-width": "4" }),
		el("path", { class: "opacity-75", fill: "currentColor", d: SPINNER_PATH })),
	() => (grid.props.loadingMessage ? read(grid.props.loadingMessage) : grid.i18n.labels.loading))));

const pinnedBoundaryOf = (table, rowsPinnable, row) => {
	const entry = getDataGridTableResolvedRows(table, rowsPinnable).find((resolved) => resolved.row === row);

	return entry ? entry.pinnedBoundary : undefined;
};

/** The body rows: skeleton / spinner while loading, the empty row, or the rows. */
const renderBodyRows = (grid) => {
	const table = grid.table;
	const layout = layoutOf(grid);
	const rowsPinnable = Boolean(layout.rowsPinnable);
	const resolvedRows = () => getDataGridTableResolvedRows(table, rowsPinnable);

	const mode = () => {
		if(grid.isLoading && grid.props.loadingMode === "skeleton" && table.atoms.pagination.get().pageSize) {
			return "skeleton";
		}

		if(grid.isLoading && grid.props.loadingMode === "spinner") {
			return "spinner";
		}

		return resolvedRows().length ? "rows" : "empty";
	};

	return when(mode, (current) => withGrid(grid, () => {
		if(current === "skeleton") {
			return renderSkeletonRows(grid);
		}

		if(current === "spinner") {
			return renderSpinnerRow(grid);
		}

		if(current === "empty") {
			return DataGridTableEmpty();
		}

		return objectList(() => resolvedRows().map((entry) => entry.row), (row) => row.id, (row) => withGrid(grid, () => DataGridTableRenderedRow({
			row,
			pinnedBoundary: rowsPinnable ? () => pinnedBoundaryOf(table, rowsPinnable, row) : undefined
		})));
	}));
};

/**
 * The grid's table: header rows, body rows (or loading / empty state), the
 * append slot, the "Add row" row and an optional footer.
 *
 * @param {object} [props]
 * @param {*} [props.footerContent] DataGridTableFootRow(s) for a <tfoot>
 * @param {boolean} [props.renderHeader] default true
 */
export const DataGridTable = (...args) => {
	const { props } = parseArgs(args);
	const [own] = pick(props, ["footerContent", "renderHeader"]);
	const grid = useDataGrid();
	const layout = layoutOf(grid);
	const renderHeader = own.renderHeader !== false;

	return DataGridTableViewport(DataGridTableBase(
		renderHeader ? renderHead(grid) : null,
		renderHeader && (layout.stripped || !layout.rowBorder) ? DataGridTableRowSpacer() : null,
		DataGridTableBody(renderBodyRows(grid), slotContent(grid, grid.props.appendRow) || null, DataGridTableAddRow()),
		own.footerContent ? DataGridTableFoot(slotContent(grid, own.footerContent)) : null
	));
};

/** Just the header, in its own table (split header / body layouts). */
export const DataGridTableHeader = () => {
	const grid = useDataGrid();

	return DataGridTableViewport(DataGridTableBase(renderHead(grid)));
};

// --- scroll area --------------------------------------------------------------

const MIN_THUMB_SIZE = 24;
const BASE_THUMB_MIN = 16;
const FALLBACK_SCROLLBAR_SIZE = 12;
const SCROLLBAR_EDGE_GAP = 1;
const SCROLLBAR_CLASSNAME = "flex touch-none p-px transition-colors select-none data-[orientation=horizontal]:mb-px data-[orientation=horizontal]:h-[var(--data-grid-scrollbar-size,0.625rem)] data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:border-t data-[orientation=horizontal]:border-t-transparent data-[orientation=vertical]:me-px data-[orientation=vertical]:h-full data-[orientation=vertical]:w-[var(--data-grid-scrollbar-size,0.625rem)] data-[orientation=vertical]:border-s data-[orientation=vertical]:border-s-transparent";
const SCROLLBAR_THUMB_CLASSNAME = "bg-border rounded-full relative flex-1 before:absolute before:-inset-0.5";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const stickyFooterHeight = (tableNode) => {
	const footer = tableNode && tableNode.tagName === "TABLE" ? tableNode.tFoot : null;

	if(!footer) {
		return 0;
	}

	const sticky = [footer, footer.rows[0] && footer.rows[0].cells[0]].some((node) => node && getComputedStyle(node).position === "sticky");

	return sticky ? footer.getBoundingClientRect().height : 0;
};

/**
 * One overlay scrollbar (Base UI's ScrollArea.Scrollbar): rendered only while
 * its axis overflows, the thumb sized and moved from the viewport.
 */
const scrollbar = (viewport, orientation, style) => {
	const horizontal = orientation === "horizontal";
	const thumb = el("div", { "data-orientation": orientation, "data-slot": "data-grid-thumb", class: SCROLLBAR_THUMB_CLASSNAME });
	const bar = el("div", {
		"aria-hidden": "true",
		"data-orientation": orientation,
		"data-slot": "data-grid-scrollbar",
		class: SCROLLBAR_CLASSNAME,
		style: Object.assign({ position: "absolute" }, horizontal
			? { insetInlineStart: "0px", insetInlineEnd: "0px", bottom: "0px" }
			: { top: "0px", bottom: "0px", insetInlineEnd: "0px" }, style ? style() : {})
	}, thumb);

	const sync = () => {
		const view = horizontal ? viewport.clientWidth : viewport.clientHeight;
		const content = horizontal ? viewport.scrollWidth : viewport.scrollHeight;
		const track = horizontal ? bar.clientWidth - 2 : bar.clientHeight - 2;
		const size = content > 0 ? clamp((view / content) * track, BASE_THUMB_MIN, track) : track;
		const range = Math.max(0, content - view);
		const position = horizontal ? Math.abs(viewport.scrollLeft) : viewport.scrollTop;
		const offset = range > 0 ? (position / range) * (track - size) : 0;

		thumb.style[horizontal ? "width" : "height"] = `${size}px`;
		thumb.style.flex = "none";
		thumb.style.transform = horizontal ? `translate3d(${offset}px,0,0)` : `translate3d(0,${offset}px,0)`;
	};

	const drag = { start: 0, scroll: 0, active: false };

	thumb.addEventListener("pointerdown", (event) => {
		event.preventDefault();
		event.stopPropagation();
		drag.active = true;
		drag.start = horizontal ? event.clientX : event.clientY;
		drag.scroll = horizontal ? viewport.scrollLeft : viewport.scrollTop;
		thumb.setPointerCapture(event.pointerId);
	});
	thumb.addEventListener("pointermove", (event) => {
		if(!drag.active) {
			return;
		}

		const view = horizontal ? viewport.clientWidth : viewport.clientHeight;
		const content = horizontal ? viewport.scrollWidth : viewport.scrollHeight;
		const track = (horizontal ? bar.clientWidth : bar.clientHeight) - 2;
		const size = parseFloat(thumb.style[horizontal ? "width" : "height"]) || track;
		const room = Math.max(1, track - size);
		const delta = ((horizontal ? event.clientX : event.clientY) - drag.start) / room * Math.max(0, content - view);

		viewport[horizontal ? "scrollLeft" : "scrollTop"] = drag.scroll + delta;
	});
	thumb.addEventListener("pointerup", () => {
		drag.active = false;
	});
	bar.addEventListener("pointerdown", (event) => {
		if(event.target !== bar) {
			return;
		}

		const rect = bar.getBoundingClientRect();
		const view = horizontal ? viewport.clientWidth : viewport.clientHeight;
		const content = horizontal ? viewport.scrollWidth : viewport.scrollHeight;
		const ratio = horizontal ? (event.clientX - rect.left) / rect.width : (event.clientY - rect.top) / rect.height;

		viewport[horizontal ? "scrollLeft" : "scrollTop"] = ratio * content - view / 2;
	});

	return { bar, sync };
};

/**
 * The grid's scroll container (Base UI ScrollArea structure): overlay
 * scrollbars per overflowing axis, the horizontal one inset past pinned
 * columns, and under `headerSticky` a vertical track that starts below the
 * sticky header.
 *
 * @param {object} [props]
 * @param {("horizontal"|"vertical"|"both")} [props.orientation] default both
 */
export const DataGridScrollArea = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "orientation"]);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const orientation = own.orientation || "both";
	const showHorizontal = orientation !== "vertical";
	const showVertical = orientation !== "horizontal";
	const customVertical = showVertical && Boolean(layout.headerSticky);
	const overflow = state({ x: false, y: false, custom: false });
	const metrics = { headerHeight: 0, thumbHeight: 0, thumbTop: 0, trackHeight: 0 };
	const overlay = { node: null };

	const content = el("div", { "data-slot": "scroll-area-content", role: "presentation", style: { minWidth: "fit-content" } }, ...children);
	const viewport = el("div", {
		"data-slot": "scroll-area-viewport",
		tabindex: () => (overflow.x || overflow.y ? "0" : "-1"),
		class: "base-ui-disable-scrollbar size-full",
		style: { overflow: "scroll", scrollbarWidth: "none" }
	}, content);

	const insetStyle = () => {
		const start = layout.columnsPinnable ? table.getStartTotalSize() : 0;
		const end = layout.columnsPinnable ? table.getEndTotalSize() : 0;

		return { marginInlineStart: start > 0 ? `${start}px` : "", marginInlineEnd: end > 0 ? `${end}px` : "" };
	};

	const bars = [];
	const horizontalBar = showHorizontal
		? when(() => overflow.x, () => {
			const made = scrollbar(viewport, "horizontal");

			effect(() => {
				const inset = insetStyle();

				made.bar.style.marginInlineStart = inset.marginInlineStart;
				made.bar.style.marginInlineEnd = inset.marginInlineEnd;
				untracked(() => requestAnimationFrame(made.sync));
			});
			bars.push(made);
			onDispose(() => bars.splice(bars.indexOf(made), 1));
			requestAnimationFrame(made.sync);

			return made.bar;
		})
		: null;
	const verticalBar = showVertical && !customVertical
		? when(() => overflow.y, () => {
			const made = scrollbar(viewport, "vertical");

			bars.push(made);
			onDispose(() => bars.splice(bars.indexOf(made), 1));
			requestAnimationFrame(made.sync);

			return made.bar;
		})
		: null;

	const root = el("div", Object.assign({}, rest, {
		"data-slot": "data-grid-scroll-area",
		role: "presentation",
		"data-overflow-vertical": () => (overflow.custom ? "true" : null),
		class: cn("relative", own.class),
		style: { position: "relative", overflow: "hidden" }
	}), viewport, horizontalBar, verticalBar);

	const applyMetrics = (node) => {
		node.style.setProperty("--data-grid-scrollbar-header-height", `${metrics.headerHeight}px`);
		node.style.setProperty("--data-grid-scrollbar-thumb-height", `${metrics.thumbHeight}px`);
		node.style.setProperty("--data-grid-scrollbar-thumb-top", `${metrics.thumbTop}px`);
		node.style.setProperty("--data-grid-scrollbar-track-height", `${metrics.trackHeight}px`);
	};

	const dragState = { pointerId: null, startScrollTop: 0, startY: 0 };
	const clearDrag = () => {
		dragState.pointerId = null;
		document.body.style.userSelect = "";
		document.body.style.webkitUserSelect = "";
	};

	const scrollToThumbOffset = (nextTop) => {
		const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
		const maxThumbTop = Math.max(0, metrics.trackHeight - metrics.thumbHeight);

		viewport.scrollTop = maxScroll === 0 || maxThumbTop === 0 ? 0 : (clamp(nextTop, 0, maxThumbTop) / maxThumbTop) * maxScroll;
	};

	const customOverlay = customVertical
		? when(() => overflow.custom, () => {
			const thumb = el("div", {
				class: cn("bg-border absolute end-px w-[calc(var(--data-grid-scrollbar-size,0.625rem)-0.1875rem)]", "top-(--data-grid-scrollbar-thumb-top) h-(--data-grid-scrollbar-thumb-height)", "rounded-full before:absolute before:-inset-0.5"),
				onpointerdown: (event) => {
					event.preventDefault();
					event.stopPropagation();
					event.currentTarget.setPointerCapture(event.pointerId);
					dragState.pointerId = event.pointerId;
					dragState.startScrollTop = viewport.scrollTop;
					dragState.startY = event.clientY;
					document.body.style.userSelect = "none";
					document.body.style.webkitUserSelect = "none";
				},
				onpointermove: (event) => {
					if(dragState.pointerId !== event.pointerId) {
						return;
					}

					const maxThumbTop = Math.max(0, metrics.trackHeight - metrics.thumbHeight);
					const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);

					if(maxThumbTop === 0 || maxScroll === 0) {
						return;
					}

					viewport.scrollTop = clamp(dragState.startScrollTop + ((event.clientY - dragState.startY) / maxThumbTop) * maxScroll, 0, maxScroll);
				},
				onpointerup: (event) => {
					if(dragState.pointerId === event.pointerId) {
						clearDrag();
					}
				},
				onpointercancel: clearDrag,
				onlostpointercapture: clearDrag
			});
			const node = el("div", {
				"aria-hidden": "true",
				class: "pointer-events-none absolute inset-e-px top-(--data-grid-scrollbar-header-height) z-20 h-(--data-grid-scrollbar-track-height)"
			}, el("div", {
				class: "pointer-events-auto relative h-full w-[var(--data-grid-scrollbar-size,0.625rem)] touch-none p-px",
				onpointerdown: (event) => {
					if(event.target !== event.currentTarget) {
						return;
					}

					event.preventDefault();
					event.stopPropagation();
					scrollToThumbOffset(event.clientY - event.currentTarget.getBoundingClientRect().top - metrics.thumbHeight / 2);
				}
			}, thumb));

			overlay.node = node;
			applyMetrics(node);
			onDispose(() => {
				overlay.node = null;
			});

			return node;
		})
		: null;

	const container = el("div", { class: "relative" }, root, customOverlay);

	const syncCustom = () => {
		const header = container.querySelector("[data-slot=\"data-grid-table\"] thead");
		const tableNode = container.querySelector("[data-slot=\"data-grid-table\"]");
		const hbar = container.querySelector("[data-slot=\"data-grid-scrollbar\"][data-orientation=\"horizontal\"]");
		const headerHeight = header ? header.getBoundingClientRect().height : 0;
		const footerHeight = stickyFooterHeight(tableNode);
		const hasHorizontal = showHorizontal && viewport.scrollWidth > viewport.clientWidth + 0.5;
		const hbarSize = hasHorizontal ? (hbar ? hbar.offsetHeight : 0) || FALLBACK_SCROLLBAR_SIZE : 0;
		const horizontalSize = hasHorizontal ? hbarSize + SCROLLBAR_EDGE_GAP : 0;
		const trackHeight = Math.max(0, viewport.clientHeight - headerHeight - Math.max(footerHeight, horizontalSize));
		const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
		const has = !(trackHeight === 0 || maxScroll === 0);
		const bodyHeight = Math.max(trackHeight, viewport.scrollHeight - headerHeight - footerHeight);
		const thumbHeight = has ? clamp(trackHeight * (trackHeight / bodyHeight), MIN_THUMB_SIZE, trackHeight) : trackHeight;
		const maxThumbTop = Math.max(0, trackHeight - thumbHeight);

		Object.assign(metrics, {
			headerHeight,
			trackHeight,
			thumbHeight,
			thumbTop: has && maxThumbTop > 0 ? (viewport.scrollTop / maxScroll) * maxThumbTop : 0
		});

		if(overlay.node) {
			applyMetrics(overlay.node);
		}

		if(overflow.custom !== has) {
			overflow.custom = has;
		}
	};

	const syncAll = () => {
		const x = viewport.scrollWidth > viewport.clientWidth + 0.5;
		const y = viewport.scrollHeight > viewport.clientHeight + 0.5;

		batch(() => {
			if(overflow.x !== x) {
				overflow.x = x;
			}

			if(overflow.y !== y) {
				overflow.y = y;
			}
		});

		bars.forEach((made) => made.sync());

		if(customVertical) {
			syncCustom();
		}
	};

	const frame = { id: 0 };
	const schedule = () => {
		cancelAnimationFrame(frame.id);
		frame.id = requestAnimationFrame(syncAll);
	};

	onConnected(container, () => {
		syncAll();
		viewport.addEventListener("scroll", () => {
			bars.forEach((made) => made.sync());

			if(customVertical) {
				schedule();
			}
		}, { passive: true });

		if(typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(schedule);

			observer.observe(viewport);
			observer.observe(content);
			onDispose(() => observer.disconnect());
		}

		if(typeof MutationObserver !== "undefined") {
			// Rows and columns come and go without resizing the content box
			// first (a virtual window); re-measure after DOM changes.
			const mutations = new MutationObserver(schedule);

			mutations.observe(content, { childList: true, subtree: true });
			onDispose(() => mutations.disconnect());
		}
	});

	onDispose(() => {
		cancelAnimationFrame(frame.id);
		clearDrag();
	});

	return container;
};

// --- pagination -----------------------------------------------------------------

/** The adaptive page window: first, the run around the current page, last. */
const paginationItems = (pageIndex, pageCount, limit) => {
	const sibling = Math.max(0, Math.floor(((Math.floor(limit) || 3) - 3) / 2));
	const pages = sibling * 2 + 3;
	const run = (start, length) => Array.from({ length }, (_, offset) => ({ type: "page", index: start + offset }));

	if(pageCount <= pages + 2) {
		return run(0, pageCount);
	}

	if(pageIndex <= sibling + 2) {
		return [...run(0, pages), { type: "ellipsis", direction: "next", target: pages }, { type: "page", index: pageCount - 1 }];
	}

	if(pageIndex >= pageCount - sibling - 3) {
		return [{ type: "page", index: 0 }, { type: "ellipsis", direction: "previous", target: pageCount - pages - 1 }, ...run(pageCount - pages, pages)];
	}

	return [
		{ type: "page", index: 0 },
		{ type: "ellipsis", direction: "previous", target: pageIndex - sibling - 1 },
		...run(pageIndex - sibling, sibling * 2 + 1),
		{ type: "ellipsis", direction: "next", target: pageIndex + sibling + 1 },
		{ type: "page", index: pageCount - 1 }
	];
};

/**
 * Rows-per-page select, "from - to of count", and the page buttons.
 *
 * @param {object} [props]
 * @param {number[]} [props.sizes] page sizes (default 5, 10, 25, 50, 100)
 * @param {number} [props.moreLimit] page buttons in the truncated middle (min 3, default 5)
 * @param {string} [props.info] template with {from}, {to}, {count}
 * @param {string} [props.rowsPerPageLabel]
 * @param {string} [props.previousPageLabel]
 * @param {string} [props.nextPageLabel]
 * @param {string} [props.ellipsisText]
 */
export const DataGridPagination = (...args) => {
	const { props } = parseArgs(args);
	const [own] = pick(props, ["sizes", "sizesInfo", "sizesLabel", "sizesDescription", "sizesSkeleton", "more", "moreLimit", "info", "infoSkeleton", "class", "rowsPerPageLabel", "previousPageLabel", "nextPageLabel", "ellipsisText"]);
	const grid = useDataGrid();
	const table = grid.table;
	const sizes = own.sizes || [5, 10, 25, 50, 100];
	const label = (key, fallback) => () => (own[key] !== undefined ? read(own[key]) : grid.i18n.labels[fallback]);
	const rowsPerPageLabel = label("rowsPerPageLabel", "rowsPerPage");
	const pagination = () => table.atoms.pagination.get();
	const pageCount = () => table.getPageCount();
	const btnBase = "p-0 text-sm";
	const btnArrow = `${btnBase} rtl:transform rtl:rotate-180`;

	const info = () => {
		const { pageIndex, pageSize } = pagination();
		const count = grid.recordCount;
		const from = count === 0 ? 0 : pageIndex * pageSize + 1;
		const to = Math.min((pageIndex + 1) * pageSize, count);

		if(own.info) {
			return read(own.info).replaceAll("{from}", String(from)).replaceAll("{to}", String(to)).replaceAll("{count}", String(count));
		}

		return grid.i18n.labels.paginationInfo({ from, to, count });
	};

	const arrow = (labelFn, icon, onclick, disabled) => Button({
		size: "icon-sm",
		variant: "ghost",
		class: btnArrow,
		onclick,
		disabled,
		"data-disabled": () => (disabled() ? "" : null)
	}, el("span", { class: "sr-only" }, labelFn), icon);

	const pageItems = () => paginationItems(pagination().pageIndex, pageCount(), own.moreLimit ?? 5)
		.map((item) => Object.assign({ key: item.type === "page" ? `page-${item.index}` : `ellipsis-${item.direction}` }, item));
	// Keyed like React's: a page button survives a page change (and keeps focus).
	const pageKeys = () => pageItems().map((item) => item.key);
	const ellipsisTarget = (key) => () => (pageItems().find((entry) => entry.key === key) || { target: 0 }).target;

	const renderItem = (key) => withGrid(grid, () => {
		const item = key.startsWith("page-")
			? { type: "page", index: Number(key.slice(5)) }
			: { type: "ellipsis", target: ellipsisTarget(key) };

		return renderPageItem(item);
	});

	const renderPageItem = (item) => (item.type === "page"
		? Button({
			size: "sm",
			variant: "ghost",
			"aria-label": () => grid.i18n.labels.goToPage(item.index + 1),
			"aria-current": () => (pagination().pageIndex === item.index ? "page" : null),
			class: () => cn("min-w-8", "px-1.5 text-sm", "text-muted-foreground", pagination().pageIndex === item.index && "bg-accent text-accent-foreground"),
			onclick: () => {
				if(pagination().pageIndex !== item.index) {
					table.setPageIndex(item.index);
				}
			}
		}, String(item.index + 1))
		: Button({
			size: "icon-sm",
			variant: "ghost",
			class: btnBase,
			"aria-label": () => grid.i18n.labels.goToPage(item.target() + 1),
			onclick: () => table.setPageIndex(item.target())
		}, () => (own.ellipsisText !== undefined ? own.ellipsisText : grid.i18n.labels.paginationEllipsis)));

	return el("div", {
		"data-slot": "data-grid-pagination",
		class: cn("flex grow flex-col flex-wrap items-center justify-between gap-2.5 py-2.5 sm:flex-row sm:py-0", own.class)
	},
	el("div", { class: "order-2 flex flex-wrap items-center gap-x-2.5 pb-2.5 sm:order-1 sm:pb-0" },
		when(() => grid.isLoading,
			() => own.sizesSkeleton || Skeleton({ class: "h-8 w-44" }),
			() => withGrid(grid, () => [
				el("div", { class: "text-muted-foreground text-sm" }, rowsPerPageLabel),
				// Select returns a DocumentFragment; a when() branch keeps the
				// nodes it was given to remove them later, and a fragment empties
				// on insert, so hand it the fragment's nodes instead.
				// TODO(qrp): when()/list() should expand a DocumentFragment child into its nodes.
				...fragmentNodes(Select({
					value: () => String(pagination().pageSize),
					onValueChange: (value) => table.setPageSize(Number(value))
				},
				SelectTrigger({ id: uid("data-grid-page-size"), "aria-label": rowsPerPageLabel, class: "w-fit min-w-16", size: "sm" }, SelectValue()),
				SelectContent({ align: "start", class: "min-w-(--anchor-width)" }, ...sizes.map((size) => SelectItem({ value: String(size) }, String(size))))))
			]))),
	el("div", { class: "order-1 flex flex-col items-center justify-center gap-2.5 pt-2.5 sm:order-2 sm:flex-row sm:justify-end sm:pt-0" },
		when(() => grid.isLoading,
			() => own.infoSkeleton || Skeleton({ class: "h-8 w-60" }),
			() => withGrid(grid, () => [
				el("div", { class: "text-muted-foreground order-2 text-sm text-nowrap sm:order-1" }, info),
				when(() => pageCount() > 1, () => withGrid(grid, () => el("div", { class: "order-1 flex flex-wrap items-center justify-center gap-1 sm:flex-nowrap" },
					arrow(label("previousPageLabel", "previousPage"), ChevronLeftIcon({ class: "size-4" }), () => table.previousPage(), () => !table.getCanPreviousPage()),
					list(pageKeys, (key) => key, renderItem),
					arrow(label("nextPageLabel", "nextPage"), ChevronRightIcon({ class: "size-4" }), () => table.nextPage(), () => !table.getCanNextPage()))))
			]))));
};

const fragmentNodes = (node) => (node instanceof DocumentFragment ? Array.from(node.childNodes) : [node]);

// --- column header ----------------------------------------------------------------

// Unpinning moves a column into another header list, which rebuilds its
// header: the next header built for that column takes the focus.
const pendingUnpinFocus = new WeakSet();

/**
 * A column header: a sort button, or (with move / pin / visibility / filter
 * controls) a menu trigger, plus an unpin button on pinned columns.
 *
 * @param {object} props
 * @param {object} props.column the TanStack column
 * @param {string|Function} [props.title] default `meta.headerTitle`, a string header, or the id
 * @param {*} [props.icon]
 * @param {*} [props.filter] content for the menu's filter section
 * @param {boolean} [props.visibility] show the Columns submenu (with `tableLayout.columnsVisibility`)
 */
export const DataGridColumnHeader = (...args) => {
	const { props } = parseArgs(args);
	const [own] = pick(props, ["column", "title", "icon", "class", "pinnable", "filter", "visibility"]);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const column = own.column;
	const title = () => (own.title !== undefined ? read(own.title) : getColumnHeaderLabel(column));
	const visibility = Boolean(own.visibility);
	const canSort = column.getCanSort();
	const canPin = column.getCanPin();
	const canResize = column.getCanResize();
	const isSorted = () => column.getIsSorted();
	const isPinned = () => column.getIsPinned();
	const i18n = () => grid.i18n.labels;

	const columnOrder = () => {
		const orderState = table.atoms.columnOrder.get();
		const definition = table.getAllColumns().flatMap((top) => top.getLeafColumns()).map((leaf) => leaf.id);

		return [...orderState, ...definition.filter((id) => !orderState.includes(id))];
	};

	const neighbours = () => {
		const pinned = isPinned();
		const grouped = table.options.groupedColumnMode;
		const hoisted = (target) => grouped !== false && typeof target.getIsGrouped === "function" && target.getIsGrouped();
		const bucket = pinned === "start" ? table.getStartVisibleLeafColumns() : pinned === "end" ? table.getEndVisibleLeafColumns() : table.getCenterVisibleLeafColumns();
		const renderedLeaves = bucket.filter((leaf) => !hoisted(leaf)).map((leaf) => leaf.id);
		const renderedOrder = new Map(renderedLeaves.map((id, index) => [id, index]));
		const byOrder = (a, b) => renderedOrder.get(a) - renderedOrder.get(b);
		const spans = getDataGridHeaderSpans(table);
		const coveredIds = new Set([...spans.values()].flat().map((leaf) => leaf.id));
		const peers = (column.parent ? column.parent.columns : table.getAllColumns())
			.filter((sibling) => !coveredIds.has(sibling.id))
			.map((sibling) => [...sibling.getLeafColumns(), ...(spans.get(sibling.id) || [])].map((leaf) => leaf.id).filter((id) => renderedOrder.has(id)).sort(byOrder))
			.filter((leaves) => leaves.length > 0)
			.sort((a, b) => byOrder(a[0], b[0]));
		const index = column.columns.length ? -1 : peers.findIndex((leaves) => leaves[0] === column.id);

		return {
			peers,
			index,
			left: index > 0 ? peers[index - 1] : undefined,
			right: index !== -1 && index < peers.length - 1 ? peers[index + 1] : undefined
		};
	};

	const moveBeside = (side) => {
		const { peers, index, left, right } = neighbours();
		const neighbour = side === "before" ? left : right;

		if(!neighbour) {
			return;
		}

		const moving = peers[index] || [column.id];
		const order = columnOrder().filter((id) => !moving.includes(id));
		const anchor = side === "before" ? neighbour[0] : neighbour[neighbour.length - 1];
		const at = anchor === undefined ? -1 : order.indexOf(anchor);

		if(at === -1) {
			return;
		}

		order.splice(side === "before" ? at : at + 1, 0, ...moving);
		table.setColumnOrder(order);
	};

	const handleSort = () => {
		if(!canSort) {
			return;
		}

		const sorted = isSorted();

		if(sorted === "asc") {
			column.toggleSorting(true);
		} else if(sorted === "desc") {
			column.clearSorting();
		} else {
			column.toggleSorting(false);
		}
	};

	const headerButtonClassName = cn("text-secondary-foreground/80 hover:bg-secondary data-[state=open]:bg-secondary hover:text-foreground data-[state=open]:text-foreground px-2 font-normal h-6 rounded-md", own.class);

	const sortIcon = canSort
		? () => {
			const sorted = isSorted();

			if(sorted === "desc") {
				return ArrowDownIcon({ class: "size-3.25", "aria-hidden": "true" });
			}

			return sorted === "asc"
				? ArrowUpIcon({ class: "size-3.25", "aria-hidden": "true" })
				: ChevronsUpDownIcon({ class: "mt-px size-3.25", "aria-hidden": "true" });
		}
		: null;

	const hasControls = layout.columnsMovable || (layout.columnsVisibility && visibility) || (layout.columnsPinnable && canPin) || own.filter;
	const check = (on) => when(on, () => CheckIcon({ class: "text-primary size-4 opacity-100!" }));
	const reactiveDisabled = (node, disabled) => {
		effect(() => {
			const off = disabled();

			node.toggleAttribute("data-disabled", off);

			if(off) {
				node.setAttribute("aria-disabled", "true");
			} else {
				node.removeAttribute("aria-disabled");
			}
		});

		return node;
	};

	const menuItems = () => {
		const sections = [];

		if(own.filter) {
			sections.push([DropdownMenuGroup(DropdownMenuLabel(own.filter))]);
		}

		if(canSort) {
			sections.push([
				DropdownMenuItem({ id: uid("data-grid-menu-item"), onSelect: () => (isSorted() === "asc" ? column.clearSorting() : column.toggleSorting(false)) },
					ArrowUpIcon({ class: "size-3.5!" }), el("span", { class: "grow" }, () => i18n().sortAscending), check(() => isSorted() === "asc")),
				DropdownMenuItem({ id: uid("data-grid-menu-item"), onSelect: () => (isSorted() === "desc" ? column.clearSorting() : column.toggleSorting(true)) },
					ArrowDownIcon({ class: "size-3.5!" }), el("span", { class: "grow" }, () => i18n().sortDescending), check(() => isSorted() === "desc"))
			]);
		}

		if(layout.columnsPinnable && canPin) {
			sections.push([
				DropdownMenuItem({ id: uid("data-grid-menu-item"), onSelect: () => column.pin(isPinned() === "start" ? false : "start") },
					ArrowLeftToLineIcon({ class: "size-3.5!", "aria-hidden": "true" }), el("span", { class: "grow" }, () => i18n().pinColumnStart), check(() => isPinned() === "start")),
				DropdownMenuItem({ id: uid("data-grid-menu-item"), onSelect: () => column.pin(isPinned() === "end" ? false : "end") },
					ArrowRightToLineIcon({ class: "size-3.5!", "aria-hidden": "true" }), el("span", { class: "grow" }, () => i18n().pinColumnEnd), check(() => isPinned() === "end"))
			]);
		}

		if(layout.columnsMovable) {
			sections.push([
				reactiveDisabled(DropdownMenuItem({ id: uid("data-grid-menu-item"), onSelect: () => moveBeside("before") },
					ArrowLeftIcon({ class: "size-3.5!", "aria-hidden": "true" }), el("span", {}, () => i18n().moveColumnStart)),
				() => !neighbours().left || isPinned() !== false),
				reactiveDisabled(DropdownMenuItem({ id: uid("data-grid-menu-item"), onSelect: () => moveBeside("after") },
					ArrowRightIcon({ class: "size-3.5!", "aria-hidden": "true" }), el("span", {}, () => i18n().moveColumnEnd)),
				() => !neighbours().right || isPinned() !== false)
			]);
		}

		if(layout.columnsVisibility && visibility) {
			sections.push([DropdownMenuSub(
				DropdownMenuSubTrigger({ id: uid("data-grid-menu-item") }, Settings2Icon({ class: "size-3.5!" }), el("span", {}, () => i18n().columnsMenu)),
				DropdownMenuSubContent({ side: "right" }, ...table.getAllColumns().filter((col) => col.getCanHide()).map((col) => DropdownMenuCheckboxItem({
					id: uid("data-grid-menu-item"),
					checked: () => col.getIsVisible(),
					onSelect: (event) => event.preventDefault(),
					onCheckedChange: (value) => col.toggleVisibility(Boolean(value)),
					class: getColumnHeaderLabel(col) === col.id ? "capitalize" : undefined
				}, getColumnHeaderLabel(col))))
			)]);
		}

		return sections.flatMap((section, index) => (index > 0 ? [DropdownMenuSeparator({ "data-orientation": "horizontal" }), ...section] : section));
	};

	if(hasControls) {
		// Base UI gives every menu trigger an id; so do we.
		const trigger = Button({
			id: uid("data-grid-column-menu"),
			variant: "ghost",
			class: headerButtonClassName,
			disabled: () => grid.isLoading,
			// Base UI's Button marks disabled with data-disabled too.
			"data-disabled": () => grid.isLoading
		}, own.icon || null, title, sortIcon);

		// The unpinned column's header takes the focus its unpin button had:
		// a rebuilt header as it connects, a moved one when its pin changes.
		if(pendingUnpinFocus.has(column)) {
			onConnected(trigger, () => {
				if(pendingUnpinFocus.delete(column)) {
					trigger.focus();
				}
			});
		}

		onChange(isPinned, () => {
			if(pendingUnpinFocus.has(column)) {
				queueMicrotask(() => {
					if(trigger.isConnected && pendingUnpinFocus.delete(column)) {
						trigger.focus();
					}
				});
			}
		});

		const unpinClearsResizeHandle = () => layout.columnsResizable && canResize && isPinned() === "start" &&
			!(column.getIsLastColumn("start") && table.getCenterVisibleLeafColumns().length === 0 && table.getEndVisibleLeafColumns().length === 0);

		return el("div", { class: "-ms-2 flex h-full items-center justify-between gap-1.5" },
			DropdownMenu(
				DropdownMenuTrigger({ "data-slot": "dropdown-menu-trigger" }, trigger),
				// Base UI names the popup after its trigger and leaves out Radix's aria-orientation.
				DropdownMenuContent({ class: "w-40", align: "start", "aria-labelledby": trigger.id, "aria-orientation": null }, ...menuItems())
			),
			layout.columnsPinnable && canPin
				? when(() => Boolean(isPinned()), () => withGrid(grid, () => el("span", {
					class: () => cn("-me-1 flex min-w-7 shrink-[999]", unpinClearsResizeHandle() && "pe-4")
				}, Button({
					size: "icon-sm",
					variant: "ghost",
					class: "rounded-md size-7",
					onclick: (event) => {
						const scrollArea = event.currentTarget.closest("[data-slot=\"scroll-area-viewport\"]");

						pendingUnpinFocus.add(column);
						column.pin(false);
						// The header rebuilt for the column takes focus as it connects
						// (a column window can mount it a frame later); only a column
						// that never mounts hands focus to the scroll area.
						requestAnimationFrame(() => requestAnimationFrame(() => {
							if(pendingUnpinFocus.delete(column) && scrollArea) {
								scrollArea.focus();
							}
						}));
					},
					"aria-label": () => i18n().unpinColumn(title()),
					title: () => i18n().unpinColumn(title())
				}, PinOffIcon({ class: "size-3.5! opacity-50!", "aria-hidden": "true" })))))
				: null);
	}

	if(canSort || (layout.columnsResizable && canResize)) {
		return el("div", { class: "-ms-2 flex h-full items-center" },
			Button({ variant: "ghost", class: headerButtonClassName, disabled: () => grid.isLoading, onclick: handleSort }, own.icon || null, title, sortIcon));
	}

	return el("div", {
		class: cn("text-secondary-foreground/80 inline-flex h-full items-center gap-1.5 font-normal [&_svg]:opacity-60 text-[0.8125rem] leading-[calc(1.125/0.8125)] [&_svg]:size-3.5", own.class)
	}, own.icon || null, title);
};

// --- column visibility / filter -------------------------------------------------------

/**
 * A "Toggle Columns" menu over every hideable column.
 *
 * @param {object} props
 * @param {object} [props.table] default the grid's table
 * @param {Element} props.trigger the trigger element (e.g. a Button)
 */
export const DataGridColumnVisibility = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const table = props.table || grid.table;

	if(props.trigger instanceof Element && !props.trigger.id) {
		props.trigger.id = uid("data-grid-columns-menu");
	}

	// Base UI names the popup after its trigger and the group after its label
	// (which it hides from the accessibility tree), and leaves out Radix's
	// aria-orientation.
	const labelId = uid("data-grid-columns-label");

	return DropdownMenu(
		// Base UI's trigger keeps its own slot over the rendered element's.
		DropdownMenuTrigger({ "data-slot": "dropdown-menu-trigger" }, props.trigger),
		DropdownMenuContent({ align: "end", class: "min-w-[150px]", "aria-labelledby": props.trigger instanceof Element ? props.trigger.id : null, "aria-orientation": null },
			DropdownMenuGroup({ "aria-labelledby": labelId },
				DropdownMenuLabel({ id: labelId, "aria-hidden": "true", class: "font-medium" }, () => grid.i18n.labels.toggleColumns),
				...table.getAllColumns().filter((column) => column.getCanHide()).map((column) => DropdownMenuCheckboxItem({
					class: getColumnHeaderLabel(column) === column.id ? "capitalize" : undefined,
					checked: () => column.getIsVisible(),
					onSelect: (event) => event.preventDefault(),
					onCheckedChange: (value) => column.toggleVisibility(Boolean(value))
				}, getColumnHeaderLabel(column)))))
	);
};

/**
 * A faceted multi-select filter for one column (popover with search, counts
 * and a clear action).
 *
 * @param {object} props
 * @param {object} props.column the TanStack column
 * @param {string} [props.title]
 * @param {{ label: string, value: string, icon?: Function }[]} props.options
 */
export const DataGridColumnFilter = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const column = props.column;
	const options = props.options || [];
	const search = state({ query: "" });
	const selected = () => {
		const value = column ? column.getFilterValue() : undefined;

		return new Set(Array.isArray(value) ? value : []);
	};
	const filtered = () => (search.query
		? options.filter((option) => option.label.toLowerCase().includes(search.query.toLowerCase()))
		: options);
	const toggle = (option) => {
		const next = selected();

		if(next.has(option.value)) {
			next.delete(option.value);
		} else {
			next.add(option.value);
		}

		column.setFilterValue(next.size ? Array.from(next) : undefined);
	};
	const pressable = (onActivate, extra) => Object.assign({
		role: "button",
		tabindex: "0",
		onclick: onActivate,
		onkeydown: (event) => {
			if(event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				onActivate();
			}
		}
	}, extra);

	return Popover(
		PopoverTrigger(Button({ variant: "outline", size: "sm" },
			CirclePlusIcon({ class: "size-4" }),
			props.title,
			when(() => selected().size > 0, () => withGrid(grid, () => [
				Separator({ orientation: "vertical", class: "mx-2 h-4" }),
				Badge({ variant: "secondary", class: "px-1 font-normal lg:hidden" }, () => String(selected().size)),
				el("div", { class: "hidden gap-x-1 lg:flex" }, () => (selected().size > 2
					? Badge({ variant: "secondary", class: "px-1 font-normal" }, grid.i18n.labels.filterSelectedCount(selected().size))
					: options.filter((option) => selected().has(option.value)).map((option) => Badge({ variant: "secondary", class: "px-1 font-normal" }, option.label))))
			])))),
		PopoverContent({ class: "w-[200px] p-0", align: "start" },
			el("div", { class: "p-2" }, Input({ placeholder: props.title, bind: [search, "query"], class: "h-8" })),
			el("div", { class: "max-h-[300px] overflow-y-auto" },
				when(() => filtered().length === 0,
					() => el("div", { class: "text-muted-foreground py-6 text-center text-sm" }, () => grid.i18n.labels.filterNoResults),
					() => el("div", { class: "p-1" }, list(filtered, (option) => option.value, (option) => el("div", pressable(() => toggle(option), {
						"aria-pressed": () => String(selected().has(option.value)),
						class: cn("rounded-sm relative flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm outline-hidden select-none", "hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground")
					}),
					el("div", { class: () => cn("border-primary rounded-sm flex h-4 w-4 items-center justify-center border", selected().has(option.value) ? "bg-primary text-primary-foreground" : "opacity-50 [&_svg]:invisible") }, CheckIcon({ class: "h-4 w-4" })),
					option.icon ? option.icon({ class: "text-muted-foreground h-4 w-4" }) : null,
					el("span", {}, option.label),
					when(() => {
						const facets = column ? column.getFacetedUniqueValues() : null;

						return facets && facets.get(option.value) !== undefined ? String(facets.get(option.value)) : null;
					}, (count) => el("span", { class: "ms-auto flex h-4 w-4 items-center justify-center font-mono text-xs" }, count)))))),
				when(() => selected().size > 0, () => [
					el("div", { class: "bg-border -mx-1 my-1 h-px" }),
					el("div", { class: "p-1" }, el("div", pressable(() => column.setFilterValue(undefined), {
						class: "hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground rounded-sm relative flex cursor-pointer items-center justify-center px-2 py-1.5 text-sm outline-hidden select-none"
					}), () => grid.i18n.labels.filterClear))
				])))
	);
};

// --- virtual table ------------------------------------------------------------------

/**
 * A virtualizer on qrp: `tick` counts its changes, so a thunk reading
 * `items()` / `total()` re-runs on scroll and resize.
 */
const createVirtualizer = (options) => {
	const tick = state({ n: 0 });
	const virtualizer = new Virtualizer(Object.assign({
		observeElementRect,
		observeElementOffset,
		scrollToFn: elementScroll
	}, options(), {
		onChange: () => {
			tick.n += 1;
		}
	}));
	const update = () => {
		virtualizer.setOptions(Object.assign({
			observeElementRect,
			observeElementOffset,
			scrollToFn: elementScroll
		}, options(), {
			onChange: () => {
				tick.n += 1;
			}
		}));
		virtualizer._willUpdate();
		tick.n += 1;
	};

	return {
		virtualizer,
		update,
		items: () => {
			tick.n;

			return virtualizer.getVirtualItems();
		},
		total: () => {
			tick.n;

			return virtualizer.getTotalSize();
		}
	};
};

const scrollTarget = ({ align, clientHeight, rowBottom, rowHeight, rowTop, scrollHeight, scrollTop, viewportTopOffset = 0 }) => {
	const visibleHeight = Math.max(0, clientHeight - viewportTopOffset);
	const viewportTop = scrollTop + viewportTopOffset;
	const viewportBottom = scrollTop + clientHeight;
	const target = (() => {
		if(align === "auto") {
			if(rowTop < viewportTop) {
				return rowTop - viewportTopOffset;
			}

			return rowBottom > viewportBottom ? rowBottom - clientHeight : null;
		}

		if(align === "start") {
			return rowTop - viewportTopOffset;
		}

		if(align === "end") {
			return rowBottom - clientHeight;
		}

		return rowTop - viewportTopOffset - Math.max(0, (visibleHeight - rowHeight) / 2);
	})();

	return target === null ? null : Math.min(Math.max(0, target), Math.max(0, scrollHeight - clientHeight));
};

const UTILITY_SPACER_START = Object.freeze({ id: "virtual-spacer-start", utility: "spacer-start" });
const UTILITY_SPACER_END = Object.freeze({ id: "virtual-spacer-end", utility: "spacer-end" });
const UTILITY_LOADING = Object.freeze({ id: "virtual-status-loading", utility: "loading" });
const UTILITY_COMPLETE = Object.freeze({ id: "virtual-status-complete", utility: "complete" });

/** A virtual body utility row: pinned placeholders around one center cell. */
const virtualUtilityRow = (grid, { ariaHidden, centerClass, centerStyle }, ...children) => {
	const table = grid.table;
	const layout = layoutOf(grid);
	const placeholder = (column) => el("td", {
		"aria-hidden": "true",
		style: () => Object.assign(
			layout.columnsPinnable && column.getCanPin() ? getPinningStyles(column) : {},
			layout.columnsResizable ? { width: `calc(var(--col-${column.id}-size) * 1px)` } : {}
		),
		"data-pinned": () => column.getIsPinned() || null,
		"data-last-col": () => lastColAttr(column),
		class: cn("p-0", layout.cellBorder && "border-e", layout.columnsPinnable && column.getCanPin() && `${PINNED_BODY_CELL} ${PINNED_EDGE_SHADOWS}`)
	});

	// The center cell (and its children) is built once; the pinned
	// placeholders around it follow the pinning.
	const center = el("td", {
		colspan: () => String(Math.max(table.getCenterVisibleLeafColumns().length, 1)),
		class: centerClass,
		style: centerStyle
	}, ...children);
	const fill = layout.columnsResizable ? withGrid(grid, () => DataGridTableFillBodyCell()) : null;
	const START = Object.freeze({ id: "__start" });
	const items = () => {
		const rightPinned = hasDataGridTableRightPinnedColumns(table);

		return [
			...table.getStartVisibleLeafColumns(),
			START,
			...(rightPinned && fill ? [FILL_COL] : []),
			...table.getEndVisibleLeafColumns(),
			...(!rightPinned && fill ? [FILL_COL] : [])
		];
	};

	return el("tr", ariaHidden ? { "aria-hidden": "true" } : {}, objectList(items, (item) => item.id, (item) => {
		if(item === START) {
			return center;
		}

		return item === FILL_COL ? fill : withGrid(grid, () => placeholder(item));
	}));
};

/**
 * The grid's table with virtualized rows (and, opt-in, a windowed set of
 * center columns), for long data sets inside a DataGridScrollArea (or a
 * fixed `height` of its own).
 *
 * @param {object} [props]
 * @param {number|string} [props.height] standalone scroll height
 * @param {number} [props.estimateSize] row height estimate (default 48)
 * @param {number} [props.overscan] rows rendered past the viewport (default 10)
 * @param {("auto"|"smooth")} [props.scrollBehavior]
 * @param {("auto"|"center"|"start"|"end")} [props.scrollToRowAlign]
 * @param {number|Function} [props.scrollToRowIndex] center-row index to reveal
 * @param {{ enabled?: boolean, overscan?: number }} [props.columnVirtualizerOptions]
 * @param {("auto"|"center"|"start"|"end")} [props.scrollToColumnAlign]
 * @param {number|Function} [props.scrollToColumnIndex] center-column index to reveal
 * @param {*} [props.footerContent]
 * @param {boolean} [props.renderHeader]
 * @param {Function} [props.onFetchMore] infinite mode: load the next page
 * @param {boolean|Function} [props.isFetchingMore]
 * @param {boolean|Function} [props.hasMore]
 * @param {number} [props.fetchMoreOffset]
 * @param {object} [props.virtualizerOptions] extra row virtualizer options
 */
export const DataGridTableVirtual = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const estimate = props.estimateSize === undefined ? 48 : props.estimateSize;
	const overscan = props.overscan === undefined ? 10 : props.overscan;
	const scrollBehavior = props.scrollBehavior || "auto";
	const renderHeader = props.renderHeader !== false;
	const virtualizerOptions = props.virtualizerOptions || {};
	const [custom, virtualRest] = pick(virtualizerOptions, ["estimateSize", "getItemKey", "getScrollElement", "measureElement", "overscan"]);
	const enabled = virtualizerOptions.enabled !== false;
	const columnOptions = props.columnVirtualizerOptions || {};
	const isInfinite = typeof props.onFetchMore === "function";
	const elements = { container: null, scroll: null };
	const mounted = state({ ready: false });

	const sections = () => getDataGridTableRowSections(table, layout.rowsPinnable);
	const centerRows = () => sections().centerRows;
	const centerColumns = () => table.getCenterVisibleLeafColumns();
	const columnWindowActive = () => {
		if(columnOptions.enabled !== true || layout.width === "auto") {
			return false;
		}

		const groups = getDataGridTableMergedHeaderGroups(table);

		return groups.length === 1 && groups[0].headers.every((header) => header.colSpan <= 1) && !groups[0].coveredHeaders.size;
	};
	const scrollElement = () => (custom.getScrollElement ? custom.getScrollElement({ containerElement: elements.container, scrollElement: elements.scroll }) : elements.scroll);

	const rows = createVirtualizer(() => {
		const current = untracked(centerRows);

		return Object.assign({}, virtualRest, {
			count: current.length,
			getScrollElement: scrollElement,
			getItemKey: (index) => {
				const row = current[index];

				if(!row) {
					return index;
				}

				return (custom.getItemKey && custom.getItemKey(index, row)) ?? row.id ?? index;
			},
			estimateSize: (index) => {
				const row = current[index];

				return row && custom.estimateSize ? custom.estimateSize(index, row) : estimate;
			},
			overscan: custom.overscan ?? overscan,
			measureElement: custom.measureElement
		});
	});

	const columns = createVirtualizer(() => {
		const active = untracked(columnWindowActive);
		const current = untracked(centerColumns);

		return {
			horizontal: true,
			isRtl: elements.container ? getComputedStyle(elements.container).direction === "rtl" : false,
			count: active ? current.length : 0,
			getScrollElement: scrollElement,
			getItemKey: (index) => (current[index] ? current[index].id : index),
			estimateSize: (index) => (current[index] ? current[index].getSize() : 0),
			overscan: columnOptions.overscan ?? 3
		};
	});

	const centerWindow = () => {
		if(!columnWindowActive()) {
			return undefined;
		}

		const items = columns.items();

		return items.length ? { start: items[0].index, end: items[items.length - 1].index } : undefined;
	};

	const virtualItems = () => (enabled ? rows.items() : []);

	const rowIndexes = () => new Map(centerRows().map((row, index) => [row, index]));

	const markers = () => {
		const { topRows, bottomRows } = sections();
		const center = centerRows();
		const items = virtualItems();
		const total = rows.total();
		const hasMiddle = center.length > 0 || (isInfinite && read(props.isFetchingMore)) || (isInfinite && read(props.hasMore) === false);
		const leading = enabled && center.length && items.length ? items[0].start : 0;
		const trailing = enabled && center.length && items.length ? Math.max(0, total - items[items.length - 1].end) : 0;
		const middle = enabled ? items.map((item) => center[item.index]).filter(Boolean) : center;

		return {
			hasMiddle,
			leading,
			trailing,
			entries: [
				...topRows,
				...(enabled && leading > 0 ? [UTILITY_SPACER_START] : []),
				...middle,
				...(enabled && trailing > 0 ? [UTILITY_SPACER_END] : []),
				...(isInfinite && read(props.isFetchingMore) ? [UTILITY_LOADING] : []),
				...(isInfinite && read(props.hasMore) === false && topRows.length + center.length + bottomRows.length > 0 ? [UTILITY_COMPLETE] : []),
				...bottomRows
			]
		};
	};

	const loadingMessage = () => read(grid.props.fetchingMoreMessage) || read(grid.props.loadingMessage) || grid.i18n.labels.loading;
	const allLoadedMessage = () => read(grid.props.allRowsLoadedMessage) || grid.i18n.labels.allRowsLoaded;

	const renderEntry = (entry) => withGrid(grid, () => {
		if(entry.utility === "spacer-start" || entry.utility === "spacer-end") {
			const height = () => `${entry.utility === "spacer-start" ? markers().leading : markers().trailing}px`;

			return virtualUtilityRow(grid, { ariaHidden: true, centerClass: "p-0", centerStyle: () => ({ height: height(), padding: "0px" }) });
		}

		if(entry.utility === "loading") {
			return virtualUtilityRow(grid, { centerClass: "text-muted-foreground py-4 text-center text-sm" },
				el("div", { class: "flex items-center justify-center gap-2" }, Spinner({ class: "size-4 opacity-60" }), loadingMessage));
		}

		if(entry.utility === "complete") {
			return virtualUtilityRow(grid, { centerClass: cn("text-muted-foreground py-4 text-center text-sm", "py-3 text-xs") }, allLoadedMessage);
		}

		const row = entry;
		const pinnedBoundary = () => {
			const { topRows, bottomRows } = sections();
			const { hasMiddle } = markers();
			const topIndex = topRows.indexOf(row);

			if(topIndex !== -1) {
				return topIndex === topRows.length - 1 && hasMiddle ? "top" : undefined;
			}

			const bottomIndex = bottomRows.indexOf(row);

			return bottomIndex === 0 && (topRows.length > 0 || hasMiddle) ? "bottom" : undefined;
		};

		return DataGridTableRenderedRow({
			row,
			pinnedBoundary: layout.rowsPinnable ? pinnedBoundary : undefined,
			rowIndex: () => rowIndexes().get(row),
			rowRef: enabled && custom.measureElement ? (node) => queueMicrotask(() => rows.virtualizer.measureElement(node)) : undefined,
			centerWindow
		});
	});

	const totalRows = () => {
		const { topRows, bottomRows } = sections();

		return topRows.length + centerRows().length + bottomRows.length;
	};

	const body = when(() => (totalRows() ? "rows" : grid.isLoading ? "loading" : "empty"), (mode) => withGrid(grid, () => {
		if(mode === "loading") {
			return virtualUtilityRow(grid, { centerClass: "text-muted-foreground py-4 text-center text-sm" },
				el("div", { class: "flex items-center justify-center gap-2" }, Spinner({ class: "size-4 opacity-60" }), loadingMessage));
		}

		if(mode === "empty") {
			return DataGridTableEmpty();
		}

		return objectList(() => markers().entries, (entry) => entry.id, renderEntry);
	}));

	const usesExternal = state({ value: true });
	const node = DataGridTableViewport({
		style: () => (usesExternal.value
			? {}
			: { height: px(props.height) || "", overflow: "auto", position: "relative", width: "auto" }),
		ref: (viewportNode) => {
			elements.container = viewportNode;
		}
	}, DataGridTableBase(
		renderHeader ? renderHead(grid, centerWindow) : null,
		renderHeader && (layout.stripped || !layout.rowBorder) ? DataGridTableRowSpacer() : null,
		DataGridTableBody(body, slotContent(grid, grid.props.appendRow) || null, DataGridTableAddRow()),
		props.footerContent ? DataGridTableFoot(slotContent(grid, props.footerContent)) : null
	));

	onConnected(node, () => {
		elements.scroll = getDataGridScrollAreaViewport(node) || node;
		usesExternal.value = elements.scroll !== node;

		if(!usesExternal.value) {
			node.className = cn("relative min-w-full align-top", "block");
		}

		const cleanups = [rows.virtualizer._didMount(), columns.virtualizer._didMount()];

		onDispose(() => cleanups.forEach((cleanup) => cleanup && cleanup()));
		rows.update();
		columns.update();
		mounted.ready = true;

		// Counts follow the data, the column set and the window's eligibility.
		onChange(() => [centerRows(), centerColumns(), columnWindowActive()], () => {
			rows.update();
			columns.update();
		}, { equals: (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2] });

		// Column sizes are exact reads of getSize(): resync after sizing commits.
		effect(() => {
			table.atoms.columnSizing.get();
			table.atoms.columnVisibility.get();
			table.atoms.columnOrder.get();
			table.atoms.columnPinning.get();

			if(untracked(columnWindowActive)) {
				untracked(() => {
					columns.virtualizer.measure();
				});
			}
		});
	});

	// Controlled column reveal.
	const lastColumnRequest = { key: null };

	effect(() => {
		const index = read(props.scrollToColumnIndex);

		if(!mounted.ready || !columnWindowActive() || index === undefined || index < 0 || index >= centerColumns().length) {
			return;
		}

		const key = `${props.scrollToColumnAlign || "auto"}:${scrollBehavior}:${centerColumns()[index].id}:${index}`;

		if(lastColumnRequest.key === key) {
			return;
		}

		lastColumnRequest.key = key;
		untracked(() => columns.virtualizer.scrollToIndex(index, { align: props.scrollToColumnAlign || "auto", behavior: scrollBehavior === "smooth" ? "smooth" : "auto" }));
	});

	// Controlled row reveal.
	const lastRowRequest = { key: null };

	effect(() => {
		const index = read(props.scrollToRowIndex);
		const center = centerRows();

		if(!mounted.ready || index === undefined || index < 0 || index >= center.length) {
			lastRowRequest.key = null;

			return;
		}

		const key = `${props.scrollToRowAlign || "auto"}:${scrollBehavior}:${center[index].id}:${index}`;

		if(lastRowRequest.key === key) {
			return;
		}

		lastRowRequest.key = key;
		untracked(() => {
			const scroll = scrollElement();
			const rowNode = elements.container && elements.container.querySelector(`:scope > [data-slot="data-grid-table"] > tbody > tr[data-index="${index}"]`);

			if(scroll && rowNode) {
				const scrollRect = scroll.getBoundingClientRect();
				const rowRect = rowNode.getBoundingClientRect();
				const header = renderHeader && layout.headerSticky ? elements.container.querySelector(":scope > [data-slot=\"data-grid-table\"] > thead") : null;
				const headerRect = header ? header.getBoundingClientRect() : null;
				const offset = headerRect && headerRect.top <= scrollRect.top + 0.5 && headerRect.bottom - scrollRect.top > 0 ? Math.min(scroll.clientHeight, headerRect.bottom - scrollRect.top) : 0;
				const target = scrollTarget({
					align: props.scrollToRowAlign || "auto",
					clientHeight: scroll.clientHeight,
					rowTop: scroll.scrollTop + rowRect.top - scrollRect.top,
					rowBottom: scroll.scrollTop + rowRect.bottom - scrollRect.top,
					rowHeight: rowRect.height || rowNode.offsetHeight,
					scrollHeight: scroll.scrollHeight,
					scrollTop: scroll.scrollTop,
					viewportTopOffset: offset
				});

				if(target !== null && Math.abs(target - scroll.scrollTop) >= 0.5) {
					if(enabled) {
						rows.virtualizer.scrollToOffset(target, { align: "start", behavior: scrollBehavior });
					} else {
						scroll.scrollTo({ top: target, behavior: scrollBehavior });
					}
				}

				return;
			}

			if(enabled) {
				rows.virtualizer.scrollToIndex(index, { align: props.scrollToRowAlign || "auto", behavior: scrollBehavior });
			}
		});
	});

	// Infinite mode: ask for more once the window reaches the end (once per row count).
	const fetched = { at: null };

	effect(() => {
		if(!enabled || !isInfinite || read(props.hasMore) === false || read(props.isFetchingMore)) {
			return;
		}

		const items = virtualItems();
		const last = items[items.length - 1];
		const count = centerRows().length;

		if(!last || fetched.at === count) {
			return;
		}

		if(last.index >= count - 1 - Math.max(0, props.fetchMoreOffset || 0)) {
			fetched.at = count;
			untracked(() => props.onFetchMore());
		}
	});

	return node;
};

// --- drag and drop tables ---------------------------------------------------------
//
// DataGridTableDnd (reorder columns) and DataGridTableDndRows (reorder rows).
// ReUI drives them with @dnd-kit; this is a small engine with the same
// observable behaviour: a mouse/touch sensor that activates on press, a
// keyboard sensor (Space/Enter pick up and drop, arrows jump to the next
// sortable, Escape cancels), closestCenter collisions on rects measured at
// pick-up, modifiers, sorting strategies, and dnd-kit's hidden instructions
// and live-region announcements. The collision helpers come from
// reui/sortable.core.js, the engine behind Sortable and Kanban.

const DND_KEYS = Object.freeze({
	start: ["Space", "Enter"],
	end: ["Space", "Enter", "Tab"],
	cancel: ["Escape"],
	move: ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"]
});
const DND_LIVE_REGION_STYLE = "position: fixed; top: 0px; left: 0px; width: 1px; height: 1px; margin: -1px; border: 0px; padding: 0px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); clip-path: inset(100%); white-space: nowrap;";
const DND_SORT_TRANSITION = "transform 200ms ease";
const dndCounter = { next: 0 };

const shiftRect = (rect, delta) => ({
	left: rect.left + delta.x,
	top: rect.top + delta.y,
	width: rect.width,
	height: rect.height,
	right: rect.right + delta.x,
	bottom: rect.bottom + delta.y
});

/** dnd-kit's CSS.Translate / CSS.Transform toString for a `{ x, y }` offset. */
const translateCss = (offset) => (offset ? `translate3d(${Math.round(offset.x)}px, ${Math.round(offset.y)}px, 0)` : "");
const transformCss = (offset) => (offset ? `${translateCss(offset)} scaleX(1) scaleY(1)` : "");

/** @dnd-kit/sortable's horizontalListSortingStrategy. */
const horizontalListStrategy = ({ rects, activeIndex, overIndex, index, activeNodeRect }) => {
	const activeRect = rects[activeIndex] || activeNodeRect;

	if(!activeRect) {
		return null;
	}

	const current = rects[index];
	const previous = rects[index - 1];
	const next = rects[index + 1];
	const gap = !current || (!previous && !next)
		? 0
		: activeIndex < index
			? (previous ? current.left - (previous.left + previous.width) : next.left - (current.left + current.width))
			: (next ? next.left - (current.left + current.width) : current.left - (previous.left + previous.width));

	if(index === activeIndex) {
		const target = rects[overIndex];

		if(!target) {
			return null;
		}

		return { x: activeIndex < overIndex ? target.left + target.width - (activeRect.left + activeRect.width) : target.left - activeRect.left, y: 0 };
	}

	if(index > activeIndex && index <= overIndex) {
		return { x: -activeRect.width - gap, y: 0 };
	}

	if(index < activeIndex && index >= overIndex) {
		return { x: activeRect.width + gap, y: 0 };
	}

	return { x: 0, y: 0 };
};

/** dnd-kit's restrictToVerticalAxis modifier. */
export const restrictToVerticalAxis = ({ transform }) => Object.assign({}, transform, { x: 0 });

/**
 * Focus after a reorder, as React leaves it: React moves rows and cells
 * with insertBefore inside one task, which keeps the focused node focused.
 * qrp's list may move (or rebuild) a different run of nodes, so an element
 * that had focus before the reorder and lost it gets it back.
 */
const keepFocusThrough = (fn) => {
	const focused = document.activeElement;

	fn();

	if(focused && focused !== document.body && focused.isConnected && document.activeElement !== focused) {
		focused.focus({ preventScroll: true });
	}
};

/**
 * The drag engine for the grid's DnD tables.
 *
 * @param {object} options
 * @param {Function} options.items () => ordered sortable ids
 * @param {Function} [options.collisionDetection] default closestCenter
 * @param {Function} [options.modifiers] () => modifier list
 * @param {Function} [options.strategy] sorting strategy, or null to hold items in place
 * @param {boolean} [options.overlay] the active item is drawn by an overlay (not displaced)
 * @param {object} [options.accessibility] `{ announcements, screenReaderInstructions: { draggable } }`
 * @param {Function} [options.onDragStart]
 * @param {Function} [options.onDragMove]
 * @param {Function} [options.onDragOver]
 * @param {Function} [options.onDragEnd]
 * @param {Function} [options.onDragCancel]
 */
const createGridDnd = (options) => {
	dndCounter.next += 1;
	const instance = dndCounter.next;
	const accessibility = options.accessibility || {};
	const announcements = Object.assign({}, DND_ANNOUNCEMENTS, accessibility.announcements || {});
	const instructions = accessibility.screenReaderInstructions && accessibility.screenReaderInstructions.draggable !== undefined
		? accessibility.screenReaderInstructions.draggable
		: DND_INSTRUCTIONS;
	const s = state({ activeId: null, overId: null, announcement: "", translate: null, keyboard: false });
	// id -> Set of { node, disabled } (a column registers its head cell and every body cell).
	const registry = new Map();
	const live = { drag: null };

	const entriesOf = (id) => Array.from(registry.get(id) || []).filter((entry) => entry.node.isConnected);

	// dnd-kit keeps the last node registered for an id; here, the last in
	// document order (a column's cell in the last row).
	const nodeOf = (id) => {
		const entries = entriesOf(id);

		return entries.length ? entries.reduce((last, entry) => {
			const position = last.node.compareDocumentPosition(entry.node);

			return position & Node.DOCUMENT_POSITION_FOLLOWING ? entry : last;
		}) : null;
	};

	const isDisabled = (id) => {
		const entry = nodeOf(id);

		return !entry || Boolean(read(entry.disabled));
	};

	const event = () => {
		const drag = live.drag;

		return {
			active: { id: drag.id, data: { current: drag.data } },
			over: s.overId === null ? null : { id: s.overId, data: { current: (nodeOf(s.overId) || {}).data } },
			delta: drag.translate || { x: 0, y: 0 },
			activatorEvent: drag.activatorEvent,
			collisions: drag.collisions || []
		};
	};

	const announce = (text) => {
		if(text !== null && text !== undefined) {
			s.announcement = text;
		}
	};

	const move = (raw) => {
		const drag = live.drag;
		const modifiers = options.modifiers ? options.modifiers() : [];
		const translate = modifiers.reduce((transform, modifier) => modifier({
			transform,
			active: { id: drag.id },
			activeNodeRect: drag.rect,
			draggingNodeRect: drag.rect,
			activatorEvent: drag.activatorEvent
		}), { x: raw.x, y: raw.y, scaleX: 1, scaleY: 1 });
		const collisionRect = shiftRect(drag.rect, translate);
		const collisions = (options.collisionDetection || dndClosestCenter)({
			active: { id: drag.id },
			collisionRect,
			droppableRects: drag.rects,
			droppableContainers: Array.from(drag.rects.keys()).map((id) => ({ id })),
			pointerCoordinates: drag.pointer ? { x: drag.pointer.x + raw.x, y: drag.pointer.y + raw.y } : null
		});
		const overId = dndFirstCollision(collisions);

		drag.translate = { x: translate.x, y: translate.y };
		drag.collisions = collisions;
		batch(() => {
			s.translate = drag.translate;

			if(overId !== s.overId) {
				s.overId = overId;

				if(options.onDragOver) {
					options.onDragOver(event());
				}

				announce(announcements.onDragOver(event()));
			}
		});

		if(options.onDragMove) {
			options.onDragMove(event());
		}
	};

	const finish = (kind) => {
		const drag = live.drag;

		if(!drag) {
			return;
		}

		const info = event();

		drag.cleanup.forEach((fn) => fn());
		live.drag = null;
		batch(() => {
			s.activeId = null;
			s.overId = null;
			s.translate = null;
			s.keyboard = false;
			announce(kind === "end" ? announcements.onDragEnd(info) : announcements.onDragCancel(info));
		});

		const handler = kind === "end" ? options.onDragEnd : options.onDragCancel;

		if(handler) {
			handler(info);
		}

		// dnd-kit's RestoreFocus: after a keyboard drag that lost the activator's
		// focus, the first focusable in the item's node takes it.
		if(drag.keyboard) {
			requestAnimationFrame(() => {
				if(document.activeElement === drag.activatorEvent.target) {
					return;
				}

				const entry = nodeOf(drag.id);
				const target = entry && (entry.node.matches(FOCUSABLE) ? entry.node : entry.node.querySelector(FOCUSABLE));

				if(target) {
					target.focus();
				}
			});
		}
	};

	const start = (id, init) => {
		const entry = nodeOf(id);

		if(!entry) {
			return false;
		}

		const ids = options.items().filter((item) => !isDisabled(item));
		const rects = new Map(ids.map((item) => [item, dndMeasure(nodeOf(item).node)]));

		live.drag = Object.assign({ id, data: entry.data, rect: dndMeasure(entry.node), rects, translate: { x: 0, y: 0 }, cleanup: [] }, init);
		batch(() => {
			s.activeId = id;
			s.keyboard = Boolean(init.keyboard);
			s.translate = { x: 0, y: 0 };
		});

		if(options.onDragStart) {
			options.onDragStart(event());
		}

		announce(announcements.onDragStart(event()));
		move({ x: 0, y: 0 });

		return true;
	};

	const listen = (cleanup, target, type, fn, opts) => {
		target.addEventListener(type, fn, opts);
		cleanup.push(() => target.removeEventListener(type, fn, opts));
	};

	// Mouse / touch: dnd-kit's MouseSensor and TouchSensor without an
	// activation constraint start on press.
	const pointerDown = (id, downEvent) => {
		if(live.drag || downEvent.button !== 0 || isDisabled(id)) {
			return;
		}

		const origin = { x: downEvent.clientX, y: downEvent.clientY };
		const cleanup = [];
		const swallowClick = (clickEvent) => clickEvent.stopPropagation();

		if(!start(id, { pointer: origin, activatorEvent: downEvent, keyboard: false, cleanup })) {
			return;
		}

		listen(cleanup, document, "pointermove", (moveEvent) => {
			if(moveEvent.cancelable) {
				moveEvent.preventDefault();
			}

			move({ x: moveEvent.clientX - origin.x, y: moveEvent.clientY - origin.y });
		});
		listen(cleanup, document, "pointerup", () => {
			// The click that follows this release belongs to the drag.
			document.addEventListener("click", swallowClick, true);
			setTimeout(() => document.removeEventListener("click", swallowClick, true));
			finish("end");
		});
		listen(cleanup, document, "pointercancel", () => finish("cancel"));
		listen(cleanup, document, "keydown", (keyEvent) => {
			if(keyEvent.key === "Escape") {
				keyEvent.preventDefault();
				finish("cancel");
			}
		});
		listen(cleanup, window, "dragstart", (anyEvent) => anyEvent.preventDefault());
		listen(cleanup, window, "contextmenu", (anyEvent) => anyEvent.preventDefault());
		listen(cleanup, document, "selectstart", (anyEvent) => anyEvent.preventDefault());
	};

	// @dnd-kit/sortable's sortableKeyboardCoordinates: the nearest enabled
	// droppable in the arrow's direction, by closest corners.
	const keyboardCoordinates = (code) => {
		const drag = live.drag;
		const collisionRect = shiftRect(drag.rect, drag.translate);
		const candidates = Array.from(drag.rects.keys()).filter((id) => {
			const rect = drag.rects.get(id);

			switch (code) {
				case "ArrowDown": return collisionRect.top < rect.top;
				case "ArrowUp": return collisionRect.top > rect.top;
				case "ArrowLeft": return collisionRect.left > rect.left;
				case "ArrowRight": return collisionRect.left < rect.left;
				default: return false;
			}
		}).map((id) => ({ id }));
		const collisions = dndClosestCorners({ collisionRect, droppableRects: drag.rects, droppableContainers: candidates });
		const first = dndFirstCollision(collisions);
		const closest = first === s.overId && collisions.length > 1 ? collisions[1].id : first;

		if(closest === null || closest === undefined) {
			return null;
		}

		const items = options.items();
		const target = drag.rects.get(closest);
		const after = items.indexOf(closest) > items.indexOf(drag.id);
		const offset = { x: after ? collisionRect.width - target.width : 0, y: after ? collisionRect.height - target.height : 0 };

		return offset.x && offset.y ? { x: target.left, y: target.top } : { x: target.left - offset.x, y: target.top - offset.y };
	};

	const keyDown = (id, downEvent) => {
		if(live.drag || isDisabled(id) || !DND_KEYS.start.includes(downEvent.code)) {
			return;
		}

		downEvent.preventDefault();
		const cleanup = [];

		if(!start(id, { pointer: null, activatorEvent: downEvent, keyboard: true, cleanup })) {
			return;
		}

		const reference = { x: live.drag.rect.left, y: live.drag.rect.top };
		const handler = (keyEvent) => {
			if(DND_KEYS.end.includes(keyEvent.code)) {
				keyEvent.preventDefault();
				finish("end");
			} else if(DND_KEYS.cancel.includes(keyEvent.code)) {
				keyEvent.preventDefault();
				finish("cancel");
			} else if(DND_KEYS.move.includes(keyEvent.code)) {
				keyEvent.preventDefault();
				const next = keyboardCoordinates(keyEvent.code);

				if(next) {
					move({ x: next.x - reference.x, y: next.y - reference.y });
				}
			}
		};
		// From the next task, so this keydown doesn't also drop.
		const timer = setTimeout(() => window.addEventListener("keydown", handler));

		cleanup.push(() => {
			clearTimeout(timer);
			window.removeEventListener("keydown", handler);
		});
	};

	// The offset of a sortable: the carried item follows the drag (unless an
	// overlay draws it), the others shift per the strategy. Nothing moves
	// until something is under the drag.
	const transformOf = (id) => {
		const drag = live.drag;
		const activeId = s.activeId;
		const overId = s.overId;
		const translate = s.translate;

		if(activeId === null || !drag) {
			return null;
		}

		const items = options.items();
		const activeIndex = items.indexOf(activeId);
		const overIndex = overId === null ? -1 : items.indexOf(overId);

		if(activeIndex === -1 || overIndex === -1) {
			return null;
		}

		if(id === activeId && !options.overlay) {
			return translate;
		}

		return options.strategy
			? options.strategy({ rects: items.map((item) => drag.rects.get(item)), activeIndex, overIndex, index: items.indexOf(id), activeNodeRect: drag.rect })
			: null;
	};

	const dnd = {
		describedById: `DndDescribedBy-${instance}`,
		liveRegionId: `DndLiveRegion-${instance}`,
		activeId: () => s.activeId,
		overId: () => s.overId,
		isDragging: (id) => s.activeId === id,
		isKeyboard: () => s.keyboard,
		/** The current (modified) drag offset, and the carried node's rect at pick-up. */
		translate: () => s.translate,
		activeRect: () => (s.activeId !== null && live.drag ? live.drag.rect : null),
		transformOf,
		/** The CSS transition of a sortable (none on the item a pointer carries). */
		transitionOf: (id) => {
			if(s.activeId === null) {
				return "";
			}

			return s.activeId === id && !s.keyboard ? "" : DND_SORT_TRANSITION;
		},
		indexOf: (id) => options.items().indexOf(id),
		activeIndex: () => (s.activeId === null ? -1 : options.items().indexOf(s.activeId)),
		overIndex: () => (s.overId === null ? -1 : options.items().indexOf(s.overId)),
		/** Register a sortable node for `id` while the current scope lives. */
		register: (id, node, disabled, data) => {
			const entry = { node, disabled, data };

			if(!registry.has(id)) {
				registry.set(id, new Set());
			}

			registry.get(id).add(entry);
			onDispose(() => {
				const set = registry.get(id);

				if(set) {
					set.delete(entry);
				}
			});
		},
		/** dnd-kit's useSortable `attributes`, for the activator. */
		attributes: (id, disabled) => ({
			role: "button",
			tabindex: "0",
			"aria-disabled": () => String(Boolean(read(disabled))),
			"aria-pressed": () => (s.activeId === id ? "true" : null),
			"aria-roledescription": "sortable",
			"aria-describedby": `DndDescribedBy-${instance}`
		}),
		/** dnd-kit's `listeners`, for the activator. */
		listeners: (id) => ({
			onpointerdown: (downEvent) => pointerDown(id, downEvent),
			onkeydown: (downEvent) => keyDown(id, downEvent)
		}),
		/** dnd-kit's HiddenText and LiveRegion. */
		accessibility: () => [
			el("div", { id: `DndDescribedBy-${instance}`, style: "display: none;" }, instructions),
			el("div", {
				id: `DndLiveRegion-${instance}`,
				role: "status",
				"aria-live": "assertive",
				"aria-atomic": "true",
				style: DND_LIVE_REGION_STYLE
			}, () => s.announcement)
		],
		cancel: () => finish("cancel")
	};

	onDispose(() => finish("cancel"));

	return dnd;
};

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])";

/** While a drag is on, the page shows the grabbing cursor (dnd-kit's examples do). */
const grabbingCursor = (dnd) => {
	const saved = { body: null, root: null };

	effect(() => {
		const dragging = dnd.activeId() !== null;

		untracked(() => {
			const { body, documentElement } = document;

			if(dragging && saved.body === null) {
				saved.body = body.style.cursor;
				saved.root = documentElement.style.cursor;
				body.style.cursor = "grabbing";
				documentElement.style.cursor = "grabbing";
			} else if(!dragging && saved.body !== null) {
				body.style.cursor = saved.body;
				documentElement.style.cursor = saved.root;
				saved.body = null;
				saved.root = null;
			}
		});
	});
};

const dndViewportClass = (dnd) => () => (dnd.activeId() !== null ? "relative cursor-grabbing [&_*]:cursor-grabbing!" : "relative");

/**
 * A drop on a span's leaves targets its far edge, after its last leaf moving
 * forward and before its owner moving back, so no move lands inside it.
 */
const dropBesideSpans = (table, info) => {
	const { active, over } = info;

	if(!over || active.id === over.id) {
		return info;
	}

	const rendered = [...table.getStartVisibleLeafColumns(), ...table.getCenterVisibleLeafColumns(), ...table.getEndVisibleLeafColumns()].map((column) => column.id);
	const from = rendered.indexOf(String(active.id));
	const to = rendered.indexOf(String(over.id));

	if(from === -1 || to === -1) {
		return info;
	}

	const spans = Array.from(getDataGridHeaderSpans(table));
	const match = spans.find(([ownerId, covered]) => [ownerId, ...covered.map((column) => column.id)].includes(String(over.id)));

	if(!match) {
		return info;
	}

	const leaves = [match[0], ...match[1].map((column) => column.id)];

	if(leaves.includes(String(active.id))) {
		return info;
	}

	const edge = from < to ? leaves[leaves.length - 1] : leaves[0];

	return edge === String(over.id) ? info : Object.assign({}, info, { over: Object.assign({}, over, { id: edge }) });
};

/** Skeleton / empty / rows for a DnD body, as DataGridTable's body does. */
const dndBodyRows = (grid, renderRow, ownerOf) => {
	const table = grid.table;
	const mode = () => {
		if(grid.isLoading && grid.props.loadingMode === "skeleton" && table.atoms.pagination.get().pageSize) {
			return "skeleton";
		}

		return table.getRowModel().rows.length ? "rows" : "empty";
	};

	return when(mode, (current) => withGrid(grid, () => {
		if(current === "skeleton") {
			return renderSkeletonRows(grid);
		}

		if(current === "empty") {
			return DataGridTableEmpty();
		}

		return objectList(() => table.getRowModel().rows, (row) => row.id, (row) => withGrid(grid, () => renderRow(row)), ownerOf);
	}));
};

/** The head rows of a DnD table: `renderHeader(header, covered)` builds each cell. */
const dndHead = (grid, renderHeader) => {
	const table = grid.table;
	const groups = () => getDataGridTableMergedHeaderGroups(table);
	const items = (index) => {
		const group = groups()[index];

		if(!group) {
			return [];
		}

		return [...group.startHeaders, ...group.centerHeaders, ...(index === 0 ? [FILL_HEAD] : []), ...group.endHeaders];
	};

	return DataGridTableHead(list(() => groups().map((_, index) => index), (index) => index,
		(index) => withGrid(grid, () => DataGridTableHeadRow(objectList(() => items(index), (item) => item.id, (item) => withGrid(grid, () => {
			if(item.marker === "fill") {
				return DataGridTableFillHeadCell({ rowSpan: () => groups().length });
			}

			const covered = untracked(() => {
				const group = groups()[index];

				return group ? group.coveredHeaders.get(item.id) : undefined;
			});

			return renderHeader(item, covered);
		}), (item) => item.column || item)))));
};

/**
 * Column reordering by drag: every header gets a grip, and a column's head
 * and body cells move together.
 *
 * @param {object} props
 * @param {Function} props.handleDragEnd ({ active, over }) => void: reorder `columnOrder`
 * @param {*} [props.footerContent] DataGridTableFootRow(s) for a <tfoot>
 * @param {object} [props.accessibility] dnd-kit's `{ announcements, screenReaderInstructions }`
 */
export const DataGridTableDnd = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const holder = { viewport: null };

	// Restrict dragging to the table's box, horizontally only.
	const restrictToTableBounds = ({ transform, draggingNodeRect }) => {
		if(!draggingNodeRect || !holder.viewport) {
			return Object.assign({}, transform, { y: 0 });
		}

		const box = holder.viewport.getBoundingClientRect();
		const minX = box.left - draggingNodeRect.left;
		const maxX = box.right - draggingNodeRect.left - draggingNodeRect.width;

		return Object.assign({}, transform, { x: Math.min(Math.max(transform.x, minX), maxX), y: 0 });
	};

	const dnd = createGridDnd({
		items: () => table.state.columnOrder || [],
		strategy: horizontalListStrategy,
		modifiers: () => [restrictToTableBounds],
		accessibility: props.accessibility,
		onDragEnd: (info) => keepFocusThrough(() => props.handleDragEnd(dropBesideSpans(table, info)))
	});

	grabbingCursor(dnd);

	const isSticky = (column) => Boolean(layout.columnsPinnable) && column.getCanPin() && Boolean(column.getIsPinned());

	const sortableStyle = (column, extra) => () => {
		const dragging = dnd.isDragging(column.id);

		return Object.assign({
			opacity: dragging ? "0.8" : "1",
			transition: dnd.transitionOf(column.id),
			cursor: dragging ? "grabbing" : ""
		}, isSticky(column) ? {} : {
			position: "relative",
			transform: translateCss(dnd.transformOf(column.id)),
			zIndex: dragging ? "1" : "0"
		}, extra());
	};

	const header = (item, covered) => {
		const column = item.column;
		const coveredHeaders = covered || [];
		const isGroup = column.columns.length > 0;
		const isSpan = coveredHeaders.length > 0;
		const disabled = () => Boolean(column.getIsPinned()) || isGroup || isSpan;
		const canOrder = () => column.columnDef.enableColumnOrdering !== false && !disabled();
		const resizeHeader = getDataGridHeadCellResizeHeader(item, coveredHeaders);
		const th = DataGridTableHeadRowCell({
			header: item,
			coveredHeaders,
			dndStyle: sortableStyle(column, () => ({
				whiteSpace: "nowrap",
				width: layout.columnsResizable
					? getDataGridHeadCellSizeVar(item, coveredHeaders)
					: px(coveredHeaders.reduce((sum, entry) => sum + entry.column.getSize(), item.column.getSize()))
			}))
		}, el("div", { class: "flex items-center justify-start gap-0.5" },
			when(canOrder, () => withGrid(grid, () => Button(Object.assign({
				size: "icon-sm",
				variant: "ghost",
				class: () => `-ms-2 size-6 ${dnd.isDragging(column.id) ? "cursor-grabbing" : "cursor-grab active:cursor-grabbing"}`
			}, dnd.attributes(column.id, disabled), dnd.listeners(column.id), {
				"aria-label": () => grid.i18n.labels.dragToReorder
			}), GripVerticalIcon({ class: "opacity-60 hover:opacity-100", "aria-hidden": "true" })))),
			el("div", { class: "grow" }, renderDataGridTableHeadCellContent(item)),
			layout.columnsResizable && resizeHeader.column.getCanResize() ? DataGridTableHeadRowCellResize({ header: resizeHeader }) : null));

		dnd.register(column.id, th, disabled);

		return th;
	};

	const cell = (entry) => {
		const column = entry.column;
		const td = DataGridTableBodyRowCell({
			cell: entry,
			dndStyle: sortableStyle(column, () => ({
				width: layout.columnsResizable ? `calc(var(--col-${column.id}-size) * 1px)` : px(column.getSize())
			}))
		}, cellContent(grid, entry));

		dnd.register(column.id, td, () => Boolean(column.getIsPinned()));

		return td;
	};

	const row = (entry) => {
		const cells = () => [...entry.getStartVisibleCells(), ...entry.getCenterVisibleCells(), FILL_HEAD, ...entry.getEndVisibleCells()];
		const tr = DataGridTableBodyRow({ row: entry }, objectList(cells, (item) => item.id,
			(item) => withGrid(grid, () => (item.marker === "fill" ? DataGridTableFillBodyCell() : cell(item)))));

		return [tr, when(() => entry.getIsExpanded(), () => withGrid(grid, () => DataGridTableBodyRowExpandded({ row: entry })))];
	};

	return [
		DataGridTableViewport({ class: dndViewportClass(dnd), ref: (node) => { holder.viewport = node; } },
			DataGridTableBase(
				dndHead(grid, header),
				layout.stripped || !layout.rowBorder ? DataGridTableRowSpacer() : null,
				DataGridTableBody(dndBodyRows(grid, row)),
				props.footerContent ? DataGridTableFoot(slotContent(grid, props.footerContent)) : null
			)),
		...dnd.accessibility()
	];
};

// The row whose cells are being built: DataGridTableDndRowHandle reads its
// sortable from here (ReUI's SortableRowContext).
const dndRowStack = [];

/**
 * The grip of a draggable row, for a column cell of DataGridTableDndRows.
 *
 * @param {object} [props]
 * @param {boolean} [props.disabled] render it inert (keeps the column's shape)
 * @param {string} [props.disabledLabel] label while disabled
 */
export const DataGridTableDndRowHandle = (...args) => {
	const { props } = parseArgs(args);
	const [own] = pick(props, ["class", "disabled", "disabledLabel"]);
	const grid = useDataGrid();
	const context = dndRowStack[dndRowStack.length - 1];
	const base = "size-7 cursor-grab opacity-70 hover:bg-transparent hover:opacity-100 active:cursor-grabbing";
	const disabledLabel = () => own.disabledLabel ?? grid.i18n.labels.reorderingUnavailable;

	if(!context || own.disabled) {
		return Button({
			variant: "ghost",
			size: "icon-sm",
			class: cn(base, own.disabled && "cursor-not-allowed", own.class),
			"aria-label": () => (own.disabled ? disabledLabel() : grid.i18n.labels.dragToReorderRow),
			title: own.disabled ? disabledLabel : undefined,
			disabled: true
		}, GripHorizontalIcon({ "aria-hidden": "true" }));
	}

	return Button(Object.assign({
		variant: "ghost",
		size: "icon-sm",
		class: cn(base, own.class),
		"aria-label": () => grid.i18n.labels.dragToReorderRow
	}, context.dnd.attributes(context.id, false), context.dnd.listeners(context.id)), GripHorizontalIcon({ "aria-hidden": "true" }));
};

/**
 * Row reordering by drag: a DataGridTableDndRowHandle in a column carries its
 * row; a clone follows the pointer and a bar marks where it lands.
 *
 * @param {object} props
 * @param {Function} props.handleDragEnd ({ active, over }) => void: reorder the data
 * @param {Array|Function} props.dataIds the row ids, in order (a value or thunk)
 * @param {*} [props.footerContent]
 * @param {Function} [props.collisionDetection] default closestCenter
 * @param {Function[]} [props.modifiers] replaces the vertical-axis restriction
 * @param {Function|null} [props.sortingStrategy] default: rows hold still
 * @param {Function} [props.renderRowDecoration] ({ row, isDragging, isOver }) => Renderable
 * @param {boolean} [props.dropIndicator] default true
 * @param {Function} [props.onDragStart]
 * @param {Function} [props.onDragMove]
 * @param {Function} [props.onDragOver]
 * @param {Function} [props.onDragCancel]
 * @param {object} [props.accessibility]
 */
export const DataGridTableDndRows = (...args) => {
	const { props } = parseArgs(args);
	const grid = useDataGrid();
	const table = grid.table;
	const layout = layoutOf(grid);
	const holder = { viewport: null };
	const dropIndicator = props.dropIndicator !== false;
	const carried = state({ value: null });

	// The container clamp: a dragged row cannot leave the grid (vertically;
	// horizontally only while the default axis restriction is in force).
	const restrictToTableContainer = ({ transform, draggingNodeRect }) => {
		if(!holder.viewport || !draggingNodeRect) {
			return transform;
		}

		const box = holder.viewport.getBoundingClientRect();
		const minX = box.left - draggingNodeRect.left;
		const maxX = box.right - draggingNodeRect.right;
		const minY = box.top - draggingNodeRect.top;
		const maxY = box.bottom - draggingNodeRect.bottom;

		return Object.assign({}, transform, {
			x: props.modifiers ? transform.x : Math.max(minX, Math.min(maxX, transform.x)),
			y: Math.max(minY, Math.min(maxY, transform.y))
		});
	};

	// The carried row's measurements, read off the source row at pick-up.
	const pickUpRow = (id) => {
		const container = holder.viewport;
		const head = container ? container.querySelector("thead tr") : null;

		if(!container || !head) {
			carried.value = null;

			return;
		}

		const source = Array.from(container.querySelectorAll("tbody tr[data-row-id]")).find((candidate) => candidate.dataset.rowId === String(id));
		const height = source ? source.getBoundingClientRect().height : 0;
		const isFill = (node) => ["data-grid-table-fill-body-cell", "data-grid-table-fill-head-cell"].includes(node.getAttribute("data-slot"));
		const columns = Array.from((source || head).children).filter((node) => !isFill(node)).map((node) => node.getBoundingClientRect().width);
		const padding = Array.from(source ? source.children : []).filter((node) => !isFill(node)).map((node) => {
			const style = getComputedStyle(node);

			return { start: style.paddingInlineStart, end: style.paddingInlineEnd };
		});

		carried.value = { id, width: columns.reduce((total, width) => total + width, 0), height, columns, padding };
	};

	const dnd = createGridDnd({
		items: () => read(props.dataIds) || [],
		collisionDetection: props.collisionDetection,
		strategy: props.sortingStrategy || null,
		overlay: true,
		modifiers: () => [...(props.modifiers || [restrictToVerticalAxis]), restrictToTableContainer],
		accessibility: props.accessibility,
		onDragStart: (info) => {
			pickUpRow(info.active.id);

			if(props.onDragStart) {
				props.onDragStart(info);
			}
		},
		onDragMove: props.onDragMove,
		onDragOver: props.onDragOver,
		onDragCancel: (info) => {
			carried.value = null;

			if(props.onDragCancel) {
				props.onDragCancel(info);
			}
		},
		onDragEnd: (info) => {
			carried.value = null;
			keepFocusThrough(() => props.handleDragEnd(info));
		}
	});

	grabbingCursor(dnd);

	const renderRow = (entry) => {
		const id = entry.id;
		const parent = entry.getParentRow ? entry.getParentRow() : null;
		const data = { type: "data-grid-row", depth: entry.depth, index: entry.index, parentId: parent ? parent.id : null };
		const dragging = () => dnd.isDragging(id);
		const isOver = () => dnd.overId() === id;
		const dropEdge = () => {
			const activeIndex = dnd.activeIndex();
			const overIndex = dnd.overIndex();

			if(!dropIndicator || activeIndex === -1 || dnd.indexOf(id) !== overIndex || dragging()) {
				return null;
			}

			return activeIndex < overIndex ? "bottom" : "top";
		};
		const style = () => Object.assign({
			transform: transformCss(dnd.transformOf(id)),
			zIndex: dragging() ? "1" : "0",
			position: "relative",
			cursor: dragging() ? "grabbing" : "",
			opacity: "",
			outline: "",
			outlineOffset: ""
		}, dragging() ? { opacity: "0.4", outline: "1px dashed var(--border)", outlineOffset: "-1px" } : {});

		const lastCell = () => {
			const cells = entry.getVisibleCells();

			return cells[cells.length - 1];
		};

		const renderCell = (item) => {
			const extras = () => (item === lastCell() ? [
				props.renderRowDecoration
					? when(() => props.renderRowDecoration({ row: entry, isDragging: dragging(), isOver: isOver() }), (decoration) => el("div", {
						"aria-hidden": "true",
						"data-slot": "data-grid-table-row-decoration",
						class: "pointer-events-none absolute inset-0"
					}, decoration))
					: null,
				when(dropEdge, (edge) => el("div", {
					"aria-hidden": "true",
					"data-slot": "data-grid-table-row-drop-indicator",
					"data-edge": edge,
					class: "pointer-events-none absolute inset-0 z-20"
				}, el("span", { class: "bg-primary absolute inset-y-0 start-0 w-0.5" })))
			] : []);

			return DataGridTableBodyRowCell({ cell: item }, cellContent(grid, item), extras());
		};

		const cells = () => {
			const visible = entry.getVisibleCells();

			return [...visible.filter((item) => item.column.getIsPinned() !== "end"), FILL_HEAD, ...visible.filter((item) => item.column.getIsPinned() === "end")];
		};

		dndRowStack.push({ dnd, id });

		try {
			const tr = DataGridTableBodyRow({ row: entry, dndStyle: style, dndDragging: dragging },
				objectList(cells, (item) => item.id, (item) => withGrid(grid, () => {
					dndRowStack.push({ dnd, id });

					try {
						return item.marker === "fill" ? DataGridTableFillBodyCell() : renderCell(item);
					} finally {
						dndRowStack.pop();
					}
				})));

			dnd.register(id, tr, false, data);

			return [tr, when(() => entry.getIsExpanded(), () => withGrid(grid, () => DataGridTableBodyRowExpandded({ row: entry })))];
		} finally {
			dndRowStack.pop();
		}
	};

	// The carried row: a clone outside the table, following the drag
	// (dnd-kit's DragOverlay, portaled to <body>).
	const overlay = () => {
		const current = carried.value;
		const row = current ? table.getRowModel().rows.find((entry) => entry.id === current.id) : null;

		if(!current || !row) {
			return null;
		}

		return el("table", {
			"aria-hidden": "true",
			style: { width: `${current.width}px`, tableLayout: "fixed" },
			class: "bg-background border-border pointer-events-none cursor-grabbing rounded-md border shadow-lg"
		}, el("tbody", {}, el("tr", {
			style: current.height ? { height: `${current.height}px` } : {},
			class: "[&>td]:p-0 [&>td]:align-middle"
		}, ...row.getVisibleCells().map((item, index) => el("td", {
			style: { width: `${current.columns[index] ?? item.column.getSize()}px` }
		}, el("div", {
			class: cn("truncate", !current.padding[index] && "px-3"),
			style: current.padding[index] ? { paddingInlineStart: current.padding[index].start, paddingInlineEnd: current.padding[index].end } : {}
		}, cellContent(grid, item)))))));
	};

	const overlayHost = { node: null };

	effect(() => {
		const id = dnd.activeId();

		untracked(() => {
			if(id === null) {
				if(overlayHost.node) {
					overlayHost.node.remove();
					overlayHost.node = null;
				}

				return;
			}

			if(!overlayHost.node) {
				overlayHost.node = el("div", { style: "position: fixed; touch-action: none; left: 0px; top: 0px; box-sizing: border-box;" }, reactiveIn(grid, overlay));
				document.body.append(overlayHost.node);
			}
		});
	});

	// dnd-kit's PositionedOverlay: over the source row's rect, moved by the drag.
	effect(() => {
		const translate = dnd.translate();
		const rect = dnd.activeRect();

		untracked(() => {
			if(!overlayHost.node || !rect) {
				return;
			}

			Object.assign(overlayHost.node.style, {
				width: `${rect.width}px`,
				height: `${rect.height}px`,
				transform: `translate3d(${rect.left + (translate ? translate.x : 0)}px, ${rect.top + (translate ? translate.y : 0)}px, 0)`
			});
		});
	});

	onDispose(() => {
		if(overlayHost.node) {
			overlayHost.node.remove();
		}
	});

	return [
		DataGridTableViewport({ class: dndViewportClass(dnd), ref: (node) => { holder.viewport = node; } },
			DataGridTableBase(
				dndHead(grid, (item, covered) => {
					const coveredHeaders = covered || [];
					const resizeHeader = getDataGridHeadCellResizeHeader(item, coveredHeaders);

					return DataGridTableHeadRowCell({ header: item, coveredHeaders },
						renderDataGridTableHeadCellContent(item),
						layout.columnsResizable && resizeHeader.column.getCanResize() ? DataGridTableHeadRowCellResize({ header: resizeHeader }) : null);
				}),
				layout.stripped || !layout.rowBorder ? DataGridTableRowSpacer() : null,
				// A row keeps its node while its data object does: reordering the
				// data moves rows (and the grip that has focus), as React's keyed
				// rows do.
				DataGridTableBody(dndBodyRows(grid, renderRow, (entry) => entry.original)),
				props.footerContent ? DataGridTableFoot(slotContent(grid, props.footerContent)) : null
			)),
		...dnd.accessibility()
	];
};
