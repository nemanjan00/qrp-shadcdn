/**
 * Data Grid cell selection — the spreadsheet controller (ReUI, MIT, Keenthemes).
 */

import type { BaseProps, QsComponent, Renderable } from "../index.js";
import type { DataGridTableInstance } from "./data-grid.js";

/** One cell write in a batch. */
export interface DataGridCellChange<TData = any> {
	rowId: string;
	columnId: string;
	row: TData;
	previousValue: unknown;
	value: unknown;
}

/** A cell a batch could not write. */
export interface DataGridCellRejection {
	rowId: string;
	columnId: string;
	raw: string;
	reason: "readonly" | "invalid";
}

/** What `onCellsChange` receives. */
export interface DataGridCellsChangeDetails<TData = any> {
	source: "edit" | "paste" | "fill" | "clear" | "cut";
	changes: DataGridCellChange<TData>[];
	rejected: DataGridCellRejection[];
}

/** Where a paste landed, in display indexes. */
export interface DataGridPasteTarget {
	startRowIndex: number;
	endRowIndex: number;
	rowCount?: number;
	startColumnIndex: number;
	endColumnIndex: number;
}

export interface DataGridFocusCellOptions {
	/** Also open the cell's editor, the way Enter would. */
	edit?: boolean;
}

/** The controller's imperative surface, handed to `setApi` (or `apiRef.current`). */
export interface DataGridCellSelectionApi {
	focusCell(rowId: string, columnId: string, options?: DataGridFocusCellOptions): void;
	clearSelection(): void;
	scrollToCell(rowId: string, columnId: string): void;
}

export interface DataGridCellSelectionProps {
	/** Called with the imperative api once the controller is wired, and with null when it is disposed. */
	setApi?: (api: DataGridCellSelectionApi | null) => void;
	/** ReUI's `{ current }` ref; alias of setApi. */
	apiRef?: { current: DataGridCellSelectionApi | null };
	/** Native copy, cut and paste. Default true. */
	clipboard?: boolean;
	/** Keyboard navigation and editing keys. Default true. */
	keyboard?: boolean;
}

export const DataGridCellSelection: QsComponent<DataGridCellSelectionProps>;

export interface DataGridSelectionBarProps extends BaseProps {
	label?: (count: number) => Renderable;
	clearLabel?: Renderable;
	onClear?: () => void;
}

export const DataGridSelectionBar: QsComponent<DataGridSelectionBarProps>;

export function serializeDataGridClipboardText(grid: string[][]): string;
export function parseDataGridClipboardText(text: string): string[][];
export function tileDataGridClipboardBlock(block: string[][], rowCount: number, columnCount: number): string[][];
export function getDataGridVisibleSelectedCellCount(table: DataGridTableInstance, viewport: HTMLElement | null): number;
export function getDataGridActiveRegionGrid(table: DataGridTableInstance, viewport?: HTMLElement | null): string[][] | null;
export function buildDataGridClearDetails<TData = any>(table: DataGridTableInstance, source: "clear" | "cut", activeRegionOnly: boolean, viewport?: HTMLElement | null): DataGridCellsChangeDetails<TData> | null;
export function buildDataGridPasteDetails<TData = any>(table: DataGridTableInstance, block: string[][], viewport?: HTMLElement | null): { details: DataGridCellsChangeDetails<TData>; target: DataGridPasteTarget } | null;
export function invertDataGridCellsChange<TData = any>(details: DataGridCellsChangeDetails<TData>): DataGridCellsChangeDetails<TData>;
