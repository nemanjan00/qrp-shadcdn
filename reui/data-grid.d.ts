/**
 * Data Grid — ReUI's TanStack-powered grid on qrp (ReUI, MIT, Keenthemes).
 *
 * The table engine is `@tanstack/table-core` v9 (optional peer dependency).
 * Its objects (table, column, row, cell, header) are typed loosely here so
 * the declarations load without it; see table-core's own types for them.
 */

import type { BaseProps, MaybeThunk, QsComponent, Renderable } from "../index.js";

/** A table-core table built on qrp reactivity (see `useDataGridTable`). */
export type DataGridTableInstance = any;
/** A table-core column. */
export type DataGridColumn = any;
/** A table-core row. */
export type DataGridRow = any;
/** A table-core cell. */
export type DataGridCell = any;
/** A table-core header. */
export type DataGridHeader = any;

/** Per-column extras the grid reads off `columnDef.meta`. */
export interface DataGridColumnMeta<TData = any> {
	headerTitle?: string;
	headerClassName?: string;
	cellClassName?: string;
	skeleton?: Renderable;
	expandedContent?: (row: TData) => Renderable;
	autoSize?: boolean;
	headerColSpan?: number;
	fillWidth?: boolean;
	cellEdit?: {
		editable?: boolean | ((row: TData) => boolean);
		parse?: (raw: string, row: TData) => unknown;
		format?: (value: unknown, row: TData) => string;
		clearValue?: unknown;
		control?: "text" | "textarea";
	};
}

/** The built-in labels; `i18n.labels` overrides any of them. */
export interface DataGridI18nLabels {
	sortAscending: string;
	sortDescending: string;
	pinColumnStart: string;
	pinColumnEnd: string;
	moveColumnStart: string;
	moveColumnEnd: string;
	columnsMenu: string;
	unpinColumn: (title: string) => string;
	toggleColumns: string;
	rowCreate: string;
	pinRow: string;
	unpinRow: string;
	selectRow: string;
	selectAll: string;
	expandRow: string;
	collapseRow: string;
	dragToReorder: string;
	dragToReorderRow: string;
	reorderingUnavailable: string;
	loading: string;
	empty: string;
	allRowsLoaded: string;
	rowsPerPage: string;
	paginationInfo: (info: { from: number; to: number; count: number }) => string;
	previousPage: string;
	nextPage: string;
	goToPage: (page: number) => string;
	paginationEllipsis: string;
	filterSelectedCount: (count: number) => string;
	filterNoResults: string;
	filterClear: string;
}

export interface DataGridI18nConfig {
	labels: DataGridI18nLabels;
}

export interface DataGridI18nOverrides {
	labels?: Partial<DataGridI18nLabels>;
}

export interface DataGridTableLayout {
	dense?: boolean;
	cellBorder?: boolean;
	rowBorder?: boolean;
	rowRounded?: boolean;
	stripped?: boolean;
	headerBackground?: boolean;
	footerBackground?: boolean;
	headerBorder?: boolean;
	headerSticky?: boolean;
	width?: "auto" | "fixed";
	columnsVisibility?: boolean;
	columnsResizable?: boolean;
	columnsResizeMode?: "onChange" | "onEnd";
	columnsPinnable?: boolean;
	columnsMovable?: boolean;
	columnsDraggable?: boolean;
	rowsDraggable?: boolean;
	rowsPinnable?: boolean;
	cellSelection?: boolean;
	cellSelectionMode?: "single" | "range";
	cellFillHandle?: boolean;
	cellEditMode?: "dblclick" | "click";
	cellEditEnterAdvance?: boolean;
	cellFillHandleVariant?: "dot" | "ring" | "square";
}

export interface DataGridTableClassNames {
	base?: string;
	header?: string;
	headerRow?: string;
	headerSticky?: string;
	body?: string;
	bodyRow?: string;
	footer?: string;
	edgeCell?: string;
	rowNew?: string;
	rowDirty?: string;
	rowDeleted?: string;
	rowPinned?: string;
	rowCreate?: string;
	cellFillHandle?: string;
}

export type DataGridRowStatus = "new" | "dirty" | "deleted";
export type DataGridCellStatus = "dirty" | "invalid";

export interface DataGridProps<TData = any> {
	/** The table from `useDataGridTable()`. */
	table: DataGridTableInstance;
	/** Total records (a thunk keeps it live). */
	recordCount: MaybeThunk<number>;
	isLoading?: MaybeThunk<boolean>;
	/** Label overrides (a thunk switches locale). */
	i18n?: MaybeThunk<DataGridI18nOverrides | undefined>;
	loadingMode?: "skeleton" | "spinner";
	loadingMessage?: MaybeThunk<Renderable>;
	fetchingMoreMessage?: MaybeThunk<Renderable>;
	allRowsLoadedMessage?: MaybeThunk<Renderable>;
	emptyMessage?: MaybeThunk<Renderable>;
	tableLayout?: DataGridTableLayout;
	tableClassNames?: DataGridTableClassNames;
	onRowClick?: (row: TData) => void;
	onCellsChange?: (details: any) => void;
	onCellEditRequest?: (request: any) => void;
	onCellSelectionChange?: (snapshot: any) => void;
	onCellsCopy?: (details: any) => void;
	/** Renders an "Add row" row; its click is the cue to create one. */
	onRowCreate?: () => void;
	rowCreateLabel?: MaybeThunk<Renderable>;
	/** Rendered after the data rows (a draft row). */
	appendRow?: Renderable;
	getRowStatus?: (row: TData) => DataGridRowStatus | undefined;
	getCellStatus?: (row: TData, columnId: string) => DataGridCellStatus | undefined;
}

/** What `useDataGrid()` returns inside a grid. */
export interface DataGridContext {
	table: DataGridTableInstance;
	props: DataGridProps & { tableLayout: DataGridTableLayout; tableClassNames: DataGridTableClassNames };
	readonly recordCount: number;
	readonly isLoading: boolean;
	readonly i18n: DataGridI18nConfig;
	gridId: string;
	autoSize: {
		apply(freeSpace: number): boolean;
		preview(freeSpace: number): { columnId: string; current: number; size: number } | null;
		adopt(columnId: string, size: number): void;
	};
}

/** The batteries-included table-core feature bundle. */
export const dataGridFeatures: any;

/**
 * The grid's table-core table on qrp reactivity. Takes table-core options;
 * `data` / `columns` may be thunks, `state` slices values, thunks or
 * `[state, key]` tuples.
 */
export function useDataGridTable(options: {
	data: MaybeThunk<readonly any[]>;
	columns: MaybeThunk<readonly any[]>;
	features?: any;
	state?: Record<string, unknown>;
	initialState?: Record<string, unknown>;
	[option: string]: unknown;
}): DataGridTableInstance;

export function mergeDataGridI18n(overrides?: DataGridI18nOverrides): DataGridI18nConfig;
/** The enclosing grid; call while a DataGrid child is built. */
export function useDataGrid(): DataGridContext;
export function flexRender(comp: unknown, context: unknown): Renderable;
export function getColumnHeaderLabel(column: DataGridColumn): string;
export function getDataGridHeaderSpans(table: DataGridTableInstance): Map<string, DataGridColumn[]>;
export function toDataGridDomId(value: string): string;
export function getDataGridCellSelectionCellAttrs(cell: DataGridCell): Record<string, string | boolean | undefined>;
export const dataGridCellSelectionCellClasses: string;
export function getPinningStyles(column: DataGridColumn): Record<string, string>;
export function getDataGridTreeIndentStyle(row: DataGridRow, indent?: number): Record<string, string>;
export function getDataGridScrollAreaViewport(node: Element): HTMLElement | null;
export function hasDataGridTableRightPinnedColumns(table: DataGridTableInstance): boolean;
export function getDataGridTableRowSections(table: DataGridTableInstance, rowsPinnable?: boolean): { topRows: DataGridRow[]; centerRows: DataGridRow[]; bottomRows: DataGridRow[] };
export function getDataGridTableResolvedRows(table: DataGridTableInstance, rowsPinnable?: boolean): { row: DataGridRow; pinnedBoundary?: "top" | "bottom" }[];
export function getDataGridTableMergedHeaderGroups(table: DataGridTableInstance): {
	id: string;
	headers: DataGridHeader[];
	startHeaders: DataGridHeader[];
	centerHeaders: DataGridHeader[];
	endHeaders: DataGridHeader[];
	coveredHeaders: Map<string, DataGridHeader[]>;
}[];
export function getDataGridHeadCellResizeHeader(header: DataGridHeader, coveredHeaders?: DataGridHeader[]): DataGridHeader;
export function getDataGridHeadCellSizeVar(header: DataGridHeader, coveredHeaders?: DataGridHeader[]): string;
export function renderDataGridTableHeadCellContent(header: DataGridHeader): Renderable;

/** The grid provider; its children (thunks) are built inside the grid. */
export function DataGrid(props: DataGridProps, ...children: Array<Renderable | (() => Renderable)>): any;
export const DataGridContainer: QsComponent<BaseProps & { border?: boolean }>;

export const DataGridTable: QsComponent<BaseProps & { footerContent?: Renderable; renderHeader?: boolean }>;
export const DataGridTableHeader: QsComponent<BaseProps>;
export const DataGridTableBase: QsComponent<BaseProps>;
export const DataGridTableViewport: QsComponent<BaseProps & { style?: MaybeThunk<Record<string, string>>; ref?: (node: HTMLElement) => void }>;
export const DataGridTableHead: QsComponent<BaseProps>;
export const DataGridTableHeadRow: QsComponent<BaseProps>;
export const DataGridTableHeadRowCell: QsComponent<BaseProps & { header: DataGridHeader; coveredHeaders?: MaybeThunk<DataGridHeader[] | undefined>; dndStyle?: MaybeThunk<Record<string, string>> }>;
export const DataGridTableHeadRowCellResize: QsComponent<BaseProps & { header: DataGridHeader }>;
export const DataGridTableFillHeadCell: QsComponent<BaseProps & { rowSpan?: MaybeThunk<number> }>;
export const DataGridTableFillBodyCell: QsComponent<BaseProps>;
export const DataGridTableAddRow: QsComponent<BaseProps>;
export const DataGridTableRowSpacer: QsComponent<BaseProps>;
export const DataGridTableBody: QsComponent<BaseProps>;
export const DataGridTableFoot: QsComponent<BaseProps>;
export const DataGridTableFootRow: QsComponent<BaseProps>;
export const DataGridTableFootRowCell: QsComponent<BaseProps & { colSpan?: number }>;
export const DataGridTableBodyRowSkeleton: QsComponent<BaseProps>;
export const DataGridTableBodyRowSkeletonCell: QsComponent<BaseProps & { column: DataGridColumn }>;
export const DataGridTableBodyRow: QsComponent<BaseProps & {
	row: DataGridRow;
	pinnedBoundary?: MaybeThunk<"top" | "bottom" | undefined>;
	dataIndex?: MaybeThunk<number | undefined>;
	dndStyle?: MaybeThunk<Record<string, string>>;
	dndDragging?: MaybeThunk<boolean>;
	ref?: (node: HTMLElement) => void;
}>;
export const DataGridTableBodyRowExpandded: QsComponent<BaseProps & { row: DataGridRow }>;
export const DataGridTableBodyRowCell: QsComponent<BaseProps & { cell: DataGridCell; columnIndex?: MaybeThunk<number | undefined>; dndStyle?: MaybeThunk<Record<string, string>> }>;
export const DataGridTableRenderedRow: QsComponent<BaseProps & {
	row: DataGridRow;
	pinnedBoundary?: MaybeThunk<"top" | "bottom" | undefined>;
	rowIndex?: MaybeThunk<number | undefined>;
	rowRef?: (node: HTMLElement) => void;
	centerWindow?: () => { start: number; end: number } | undefined;
}>;
export const DataGridTableEmpty: QsComponent<BaseProps>;
export const DataGridTableLoader: QsComponent<BaseProps>;
export const DataGridTableRowPin: QsComponent<BaseProps & { row: DataGridRow }>;
export const DataGridTableRowSelect: QsComponent<BaseProps & { row: DataGridRow }>;
export const DataGridTableRowSelectAll: QsComponent<BaseProps>;
export const DataGridTableRowExpand: QsComponent<BaseProps & { row: DataGridRow; indent?: number }>;

export interface DataGridTableVirtualProps extends BaseProps {
	height?: number | string;
	estimateSize?: number;
	overscan?: number;
	scrollBehavior?: "auto" | "smooth";
	scrollToRowAlign?: "auto" | "center" | "start" | "end";
	scrollToRowIndex?: MaybeThunk<number | undefined>;
	columnVirtualizerOptions?: { enabled?: boolean; overscan?: number };
	scrollToColumnAlign?: "auto" | "center" | "start" | "end";
	scrollToColumnIndex?: MaybeThunk<number | undefined>;
	footerContent?: Renderable;
	renderHeader?: boolean;
	onFetchMore?: () => void;
	isFetchingMore?: MaybeThunk<boolean>;
	hasMore?: MaybeThunk<boolean | undefined>;
	fetchMoreOffset?: number;
	virtualizerOptions?: Record<string, unknown>;
}

export const DataGridTableVirtual: QsComponent<DataGridTableVirtualProps>;
export const DataGridScrollArea: QsComponent<BaseProps & { orientation?: "horizontal" | "vertical" | "both" }>;

export interface DataGridPaginationProps extends BaseProps {
	sizes?: number[];
	moreLimit?: number;
	info?: MaybeThunk<string>;
	sizesSkeleton?: Renderable;
	infoSkeleton?: Renderable;
	rowsPerPageLabel?: MaybeThunk<string>;
	previousPageLabel?: MaybeThunk<string>;
	nextPageLabel?: MaybeThunk<string>;
	ellipsisText?: string;
}

export const DataGridPagination: QsComponent<DataGridPaginationProps>;

export interface DataGridColumnHeaderProps extends BaseProps {
	column: DataGridColumn;
	title?: MaybeThunk<string>;
	icon?: Renderable;
	pinnable?: boolean;
	filter?: Renderable;
	visibility?: boolean;
}

export const DataGridColumnHeader: QsComponent<DataGridColumnHeaderProps>;
export const DataGridColumnVisibility: QsComponent<BaseProps & { table?: DataGridTableInstance; trigger: Element }>;
export const DataGridColumnFilter: QsComponent<BaseProps & {
	column?: DataGridColumn;
	title?: string;
	options: { label: string; value: string; icon?: (props?: object) => Element }[];
}>;

/** Runs `fn` inside `grid`, so parts built later find it. */
export function withDataGrid<T>(grid: DataGridContext, fn: () => T): T;

/** A drag event of the DnD tables (dnd-kit's shape). */
export interface DataGridDragEvent {
	active: { id: string; data: { current?: unknown } };
	over: { id: string; data: { current?: unknown } } | null;
	delta: { x: number; y: number };
	activatorEvent: Event;
	collisions: { id: string; value: number }[];
}

/** A drag modifier: adjusts the drag offset (dnd-kit's Modifier). */
export type DataGridDragModifier = (args: {
	transform: { x: number; y: number; scaleX: number; scaleY: number };
	active: { id: string };
	activeNodeRect: DOMRect | null;
	draggingNodeRect: DOMRect | null;
	activatorEvent: Event;
}) => { x: number; y: number; scaleX: number; scaleY: number };

/** dnd-kit's `{ announcements, screenReaderInstructions }`. */
export interface DataGridDndAccessibility {
	announcements?: Partial<Record<"onDragStart" | "onDragOver" | "onDragEnd" | "onDragCancel", (event: { active: { id: string }; over: { id: string } | null }) => string | undefined>>;
	screenReaderInstructions?: { draggable?: string };
}

/** dnd-kit's restrictToVerticalAxis modifier. */
export const restrictToVerticalAxis: DataGridDragModifier;

export const DataGridTableDnd: QsComponent<BaseProps & {
	handleDragEnd: (event: DataGridDragEvent) => void;
	footerContent?: Renderable;
	accessibility?: DataGridDndAccessibility;
}>;

export interface DataGridTableDndRowsProps extends BaseProps {
	handleDragEnd: (event: DataGridDragEvent) => void;
	dataIds: MaybeThunk<string[]>;
	footerContent?: Renderable;
	collisionDetection?: (args: object) => { id: string; value: number }[];
	modifiers?: DataGridDragModifier[];
	sortingStrategy?: ((args: object) => { x: number; y: number } | null) | null;
	renderRowDecoration?: (context: { row: DataGridRow; isDragging: boolean; isOver: boolean }) => Renderable;
	dropIndicator?: boolean;
	onDragStart?: (event: DataGridDragEvent) => void;
	onDragMove?: (event: DataGridDragEvent) => void;
	onDragOver?: (event: DataGridDragEvent) => void;
	onDragCancel?: (event: DataGridDragEvent) => void;
	accessibility?: DataGridDndAccessibility;
}

export const DataGridTableDndRows: QsComponent<DataGridTableDndRowsProps>;
export const DataGridTableDndRowHandle: QsComponent<BaseProps & { disabled?: boolean; disabledLabel?: string }>;
