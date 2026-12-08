/** Cascader — pick a value out of a tree: drill, columns or tree mode (ReUI, MIT, Keenthemes). */

import type { QrpRenderable, Renderable } from "@nemanjan00/qrp";
import type { BaseProps, BindTuple, ClassValue, Controllable, MaybeThunk } from "../index.js";

/** One row of the tree. `data` carries anything the consumer wants back. */
export interface CascaderNode<T = any> {
	value: string;
	label?: string;
	/** A node, a thunk returning one, or an array of nodes (copied per use). */
	icon?: unknown;
	description?: string;
	children?: CascaderNode<T>[];
	/** The node has children that are not loaded yet (`getChildren`). */
	hasChildren?: boolean;
	/** Children count shown on the row before they are loaded. */
	count?: number;
	disabled?: boolean;
	/** Extra words the search matches besides the label. */
	keywords?: string[];
	data?: T;
	[key: string]: unknown;
}

export type CascaderMode = "drill" | "columns" | "tree";
export type CascaderSearchScope = "level" | "deep" | "global";
export type CascaderSelectable = "leaf" | "any" | ((node: CascaderNode) => boolean);
export type CascaderCheckedStrategy = "all" | "parent" | "child";

/** The index `buildCascaderIndex` makes: nodes by value, children and parents by key. */
export interface CascaderIndex {
	byValue: Map<string, CascaderNode>;
	childrenOf: Map<string, CascaderNode[]>;
	parentOf: Map<string, string | null>;
	[key: string]: unknown;
}

export interface CascaderLoadContext {
	signal: AbortSignal;
	cursor?: string;
	reason: string;
}

export type CascaderLoadResult<T = any> = CascaderNode<T>[] | { items: CascaderNode<T>[]; nextCursor?: string; hasMore?: boolean };

export interface CascaderValueChangeDetails {
	node: CascaderNode | null;
	path: CascaderNode[];
	nodes: CascaderNode[];
	reason: string;
}

export interface CascaderRowState {
	branch: boolean;
	selectable: boolean;
	selected: boolean;
	indeterminate: boolean;
	disabled: boolean;
	depth: number;
	[key: string]: unknown;
}

export type CascaderLabels = typeof CASCADER_LABELS;

export interface CascaderProps extends BaseProps {
	/** The tree, or a thunk returning it. */
	items: MaybeThunk<CascaderNode[]>;
	/** Flat input: the parent value of each node (adjacency list). */
	getParent?: (node: CascaderNode) => string | null | undefined;
	/** Lazy children: `null` asks for the root. */
	getChildren?: (node: CascaderNode | null, context: CascaderLoadContext) => CascaderLoadResult | Promise<CascaderLoadResult>;
	/** Server search for a query. */
	onSearch?: (query: string, context: { signal: AbortSignal; path: string[] }) => CascaderNode[] | Promise<CascaderNode[]>;
	searchDebounce?: number;
	loadKey?: MaybeThunk<unknown>;
	prefetch?: boolean;
	onLoadError?: (error: unknown, node: CascaderNode | null) => void;
	/** A string, or a string[] with `multiple`. */
	value?: Controllable<string | string[]>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	defaultValue?: string | string[];
	onValueChange?: (value: any, details: CascaderValueChangeDetails) => void;
	multiple?: boolean;
	/** Multiple: the most values that can be picked. */
	max?: number;
	/** Multiple: a branch selects its whole subtree. */
	cascade?: boolean;
	selectable?: CascaderSelectable;
	/** Single: draw the check on the selected row. Default true. */
	indicator?: boolean;
	mode?: CascaderMode;
	expandTrigger?: "click" | "hover";
	path?: Controllable<string[]>;
	defaultPath?: string[];
	onPathChange?: (path: string[], details: { reason: string }) => void;
	/** Tree mode: open branches. */
	expanded?: Controllable<string[]>;
	defaultExpanded?: string[];
	onExpandedChange?: (expanded: string[]) => void;
	open?: Controllable<boolean>;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean, details: { reason: string }) => void;
	/** Single: close on pick. Default true. */
	closeOnSelect?: boolean;
	inputValue?: Controllable<string>;
	defaultInputValue?: string;
	onInputValueChange?: (query: string) => void;
	searchScope?: CascaderSearchScope;
	filter?: (node: CascaderNode, query: string) => boolean;
	/** Opening lands on the level holding the selection. Default true. */
	revealSelected?: boolean;
	maxHeight?: number | string;
	virtualize?: boolean;
	virtualizeThreshold?: number;
	estimateRowSize?: number;
	overscan?: number;
	labels?: Partial<CascaderLabels>;
	renderItem?: (node: CascaderNode, state: CascaderRowState) => Renderable;
	/** A label block for a row; `null` keeps the default one. */
	renderLabel?: (node: CascaderNode, state: CascaderRowState) => Renderable;
	disabled?: MaybeThunk<boolean>;
	name?: string;
	form?: string;
	required?: boolean;
	readOnly?: boolean;
	invalid?: MaybeThunk<boolean>;
	/** No popup: the panel sits in the page. */
	inline?: boolean;
}

/**
 * A cascader part. Parts are deferred: the root hands them its controller, or
 * they find it through the element they were put in.
 */
export interface CascaderPart extends QrpRenderable {}

export interface CascaderPartComponent<P = {}> {
	(props: P & BaseProps, ...children: Renderable[]): CascaderPart;
	(...children: Renderable[]): CascaderPart;
}

/** The controller `withCascader` hands out. Its members are internal; read it through the hooks. */
export interface CascaderController {
	readonly mode: CascaderMode;
	readonly multiple: boolean;
	readonly inline: boolean;
	isOpen(): boolean;
	setOpen(open: boolean, reason?: string): void;
	[key: string]: any;
}

export const Cascader: (props: CascaderProps, ...children: Renderable[]) => Renderable;

export const CascaderTrigger: CascaderPartComponent<{
	/** An element to use as the trigger (a `Button`), like Base UI's `render`. */
	render?: Element;
	/** Draw the chevron. Default true. */
	showIcon?: MaybeThunk<boolean>;
	class?: ClassValue;
}>;
export const CascaderValue: CascaderPartComponent<{
	placeholder?: string;
	display?: MaybeThunk<"path" | "leaf" | "count">;
	maxSegments?: MaybeThunk<number>;
	collapse?: MaybeThunk<"middle" | "start" | "none">;
	separator?: unknown;
	showIcon?: MaybeThunk<boolean>;
}>;
export const CascaderContent: CascaderPartComponent<{
	side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
	sideOffset?: number;
	align?: "start" | "center" | "end";
	alignOffset?: number;
	anchor?: MaybeThunk<Element | { current: Element | null } | null>;
	collisionPadding?: number;
}>;
export const CascaderPanel: CascaderPartComponent;
export const CascaderNav: CascaderPartComponent;
export const CascaderBack: CascaderPartComponent;
export const CascaderBreadcrumb: CascaderPartComponent<{ maxSegments?: number; collapse?: "middle" | "start" | "none"; interactive?: boolean }>;
/** `onkeydown` (qrp's name) runs before the input's own keys; `onKeyDown` is an alias. */
export const CascaderInput: CascaderPartComponent<{ placeholder?: string; showBack?: boolean; onkeydown?: (event: KeyboardEvent) => void; onKeyDown?: (event: KeyboardEvent) => void }>;
export const CascaderList: CascaderPartComponent<{ maxHeight?: number | string }>;
export const CascaderEmpty: CascaderPartComponent;
export const CascaderStatus: CascaderPartComponent;
export const CascaderItem: CascaderPartComponent<{
	node: MaybeThunk<CascaderNode>;
	index?: number;
	depth?: MaybeThunk<number>;
	showPath?: MaybeThunk<boolean>;
	expanded?: MaybeThunk<boolean>;
	branch?: MaybeThunk<boolean>;
	selectable?: MaybeThunk<boolean>;
	selected?: MaybeThunk<boolean>;
	indeterminate?: MaybeThunk<boolean>;
	indent?: number;
	as?: "option" | "button";
	/** Runs before the row's own click logic; `onClick` is an alias. */
	onclick?: (event: MouseEvent) => void;
	onClick?: (event: MouseEvent) => void;
}>;
export const CascaderItems: CascaderPartComponent;
export const CascaderGroup: CascaderPartComponent;
export const CascaderLabel: CascaderPartComponent;
export const CascaderSeparator: CascaderPartComponent;
export const CascaderColumns: CascaderPartComponent<{ columnWidth?: number; maxHeight?: number | string }>;
export const CascaderVirtualItems: CascaderPartComponent<{ estimateSize?: number; overscan?: number }>;
export const CascaderFooter: CascaderPartComponent<{ onkeydown?: (event: KeyboardEvent) => void; onKeyDown?: (event: KeyboardEvent) => void }>;
export const CascaderAction: CascaderPartComponent<{
	icon?: unknown;
	disabled?: MaybeThunk<boolean>;
	onSelect?: (event: Event) => void;
	onclick?: (event: MouseEvent) => void;
	onClick?: (event: MouseEvent) => void;
	onkeydown?: (event: KeyboardEvent) => void;
	onKeyDown?: (event: KeyboardEvent) => void;
}>;
export const CascaderSubmenu: CascaderPartComponent<{ open?: Controllable<boolean>; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void }>;
export const CascaderSubmenuTrigger: CascaderPartComponent<{ icon?: unknown; disabled?: MaybeThunk<boolean>; onclick?: (event: MouseEvent) => void; onClick?: (event: MouseEvent) => void; onkeydown?: (event: KeyboardEvent) => void; onKeyDown?: (event: KeyboardEvent) => void }>;
export const CascaderSubmenuContent: CascaderPartComponent<{ side?: string; align?: string; sideOffset?: number; alignOffset?: number }>;
export const CascaderChip: CascaderPartComponent<{ node: CascaderNode; showRemove?: boolean; showPath?: boolean; onRemove?: () => void }>;
export const CascaderChips: CascaderPartComponent<{ placeholder?: string; strategy?: CascaderCheckedStrategy }>;

/** A custom part with the controller in hand. */
export function withCascader(render: (cascader: CascaderController) => Renderable): CascaderPart;

export function useCascaderSelection(cascader: CascaderController): {
	readonly selected: CascaderNode[];
	readonly paths: CascaderNode[][];
	readonly first: CascaderNode | null;
	readonly firstPath: CascaderNode[];
	readonly count: number;
	readonly isEmpty: boolean;
	multiple: boolean;
	remove(value: string): void;
	clear(): void;
};
export function useCascaderState(cascader: CascaderController): {
	readonly index: CascaderIndex;
	readonly path: string[];
	readonly expanded: Set<string>;
	readonly query: string;
	readonly currentParent: CascaderNode | null;
	readonly levelItems: CascaderNode[];
	readonly deepResults: CascaderNode[] | null;
	readonly renderedItems: CascaderNode[];
	readonly columns: unknown[];
	readonly treeRows: unknown[];
	readonly selectedValues: string[];
	readonly announcement: string;
};
export function useCascaderActions(cascader: CascaderController): CascaderController;
export function useCascaderSubmenu(cascader: CascaderController): { open: unknown; close(): void; setOpen(open: boolean): void };
export function useCascaderHasActions(cascader: CascaderController): boolean;
export function useCascaderAnchor(): { current: Element | null };

export const CASCADER_ROOT_KEY: string;
export const CASCADER_MORE_PREFIX: string;
export const CASCADER_LIST_HEIGHT_CLASS: string;
export const CASCADER_LIST_PAD_CLASS: string;
export const CASCADER_SCROLL_CLASS: string;
export const CASCADER_ROWS_CLASS: string;
export const CASCADER_ACTION_CLASS: string;
export const CASCADER_LABELS: Readonly<{
	search: string | ((parentLabel: string | null) => string);
	back: string;
	loading: string;
	loadingMore: string;
	loadMore: string;
	error: string;
	retry: string;
	empty: string;
	selectedCount: (count: number) => string;
	breadcrumbLabel: string;
	chipsLabel: string;
	removeChip: (label: string) => string;
	pathSeparator: string;
	rootLevel: string;
	itemCount: (count: number) => string;
	branchAffordance: string;
	selectedState: string;
	partiallySelectedState: string;
	columnsLabel: string;
	actionsLabel: string;
	submenuAffordance: string;
	panelLabel: string;
	keyboardHint: (mode: CascaderMode, dir: "ltr" | "rtl") => string;
	rootAnnouncement: (count: number) => string;
	expandedAnnouncement: (label: string, count: number) => string;
	collapsedAnnouncement: (label: string) => string;
	levelAnnouncement: (parentLabel: string, depth: number, count: number) => string;
	resultsAnnouncement: (count: number) => string;
	maxReachedAnnouncement: (max: number) => string;
	cascadeAnnouncement: (label: string, count: number, selecting: boolean) => string;
	searchingAnnouncement: string;
}>;

export function resolveCascaderLabels(labels?: Partial<CascaderLabels>): CascaderLabels;
export function buildCascaderIndex(items: CascaderNode[], getParent?: (node: CascaderNode) => string | null | undefined): CascaderIndex;
export function createCascaderMoreNode(parentKey: string, loadedCount?: number): CascaderNode;
export function isCascaderMoreNode(node: CascaderNode): boolean;
export function getCascaderChildren(index: CascaderIndex, parent: string | null): CascaderNode[];
export function isCascaderBranch(index: CascaderIndex, node: CascaderNode): boolean;
export function getCascaderCount(index: CascaderIndex, node: CascaderNode): number;
export function isCascaderDisabled(index: CascaderIndex, node: CascaderNode): boolean;
export function isCascaderSelectable(index: CascaderIndex, node: CascaderNode, selectable?: CascaderSelectable): boolean;
export function getCascaderPath(index: CascaderIndex, value: string): CascaderNode[];
export function matchesCascaderQuery(node: CascaderNode, normalizedQuery: string): boolean;
export function flattenCascaderTree(index: CascaderIndex, expanded: Set<string>, sentinels?: Set<string>): Array<{ node: CascaderNode; depth: number; expanded: boolean; branch: boolean; setSize: number; posInSet: number }>;
export function collapseCascaderPath(path: CascaderNode[], options?: { maxSegments?: number; collapse?: "middle" | "start" | "none" }): Array<{ type: "node"; node: CascaderNode } | { type: "ellipsis"; hidden: CascaderNode[] }>;
export function applyCascadeSelection(index: CascaderIndex, selected: string[], value: string, select: boolean, isSelectable?: (node: CascaderNode) => boolean): string[];
export function getCascaderSelectedDescendants(index: CascaderIndex, selected: string[]): Map<string, number>;
export function getCascaderCheckedValues(index: CascaderIndex, selected: string[], strategy: CascaderCheckedStrategy): string[];
