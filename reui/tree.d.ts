/** Tree — a headless-tree style tree view (ReUI, MIT, Keenthemes). */

import type { BaseProps, QsComponent } from "../index.js";

export interface TreeFeature {
	readonly key: string;
}

export const syncDataLoaderFeature: TreeFeature;
/** Turns on ArrowUp/Down/Left/Right/Home/End. */
export const hotkeysCoreFeature: TreeFeature;

export interface TreeItemMeta {
	itemId: string;
	level: number;
	index: number;
	parentId: string | undefined;
	setSize: number;
	posInSet: number;
}

export interface TreeItemInstance<T = any> {
	getId(): string;
	getKey(): string;
	getTree(): TreeInstance<T>;
	getItemData(): T;
	getItemName(): string;
	getItemMeta(): TreeItemMeta;
	isFolder(): boolean;
	isExpanded(): boolean;
	isFocused(): boolean;
	isSelected(): boolean;
	isDragTarget(): boolean;
	isMatchingSearch(): boolean;
	expand(): void;
	collapse(): void;
	setFocused(): void;
	primaryAction(): void;
	getParent(): TreeItemInstance<T> | undefined;
	getChildren(): TreeItemInstance<T>[];
	getIndexInParent(): number;
	getItemAbove(): TreeItemInstance<T> | undefined;
	getItemBelow(): TreeItemInstance<T> | undefined;
	isDescendentOf(parentId: string): boolean;
	equals(other: TreeItemInstance<T> | null | undefined): boolean;
	registerElement(node: Element): void;
	getElement(): Element | null;
	getProps(): Record<string, unknown>;
}

export interface TreeInstance<T = any> {
	getConfig(): TreeConfig<T>;
	getState(): { expandedItems: string[]; focusedItem: string | null };
	getItems(): TreeItemInstance<T>[];
	getItemInstance(id: string): TreeItemInstance<T>;
	getRootItem(): TreeItemInstance<T>;
	getFocusedItem(): TreeItemInstance<T> | undefined;
	focusNextItem(): void;
	focusPreviousItem(): void;
	updateDomFocus(): void;
	retrieveItemData(id: string): T;
	retrieveChildrenIds(id: string): string[];
	registerElement(node: Element): void;
	getElement(): Element | null;
	getContainerProps(label?: string): Record<string, unknown>;
	handleKey(event: KeyboardEvent): void;
}

export interface TreeConfig<T = any> {
	/** The hidden root whose children are the top level. */
	rootItemId: string;
	dataLoader: { getItem: (id: string) => T; getChildren: (id: string) => string[] | undefined };
	getItemName: (item: TreeItemInstance<T>) => string;
	isItemFolder: (item: TreeItemInstance<T>) => boolean;
	initialState?: { expandedItems?: string[]; focusedItem?: string | null };
	indent?: number;
	features?: TreeFeature[];
	onPrimaryAction?: (item: TreeItemInstance<T>) => void;
}

export function createTree<T = any>(config: TreeConfig<T>): TreeInstance<T>;

export interface TreeProps extends BaseProps {
	tree?: TreeInstance;
	/** px per level. Default 20. */
	indent?: number;
	toggleIconType?: "chevron" | "plus-minus";
	style?: Record<string, string>;
}

export const Tree: QsComponent<TreeProps>;

export interface TreeItemProps extends BaseProps {
	item: TreeItemInstance;
	style?: unknown;
	/** A single element child becomes the row (Radix's asChild). */
	asChild?: boolean;
}

export const TreeItem: QsComponent<TreeItemProps>;
export const TreeItemLabel: QsComponent<{ item?: TreeItemInstance }>;
export const TreeDragLine: QsComponent<{}>;
