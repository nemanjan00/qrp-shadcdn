/** Sortable — drag-to-reorder lists and grids (ReUI, MIT, Keenthemes). */

import type { BaseProps, BindTuple, Controllable, QsComponent } from "../index.js";
import type { Renderable } from "@nemanjan00/qrp";

/** A drag event as dnd-kit reports it. */
export interface DndEvent {
	active: { id: string; data: { containerId?: string } };
	over: { id: string; data: { containerId?: string } } | null;
	delta: { x: number; y: number };
	activatorEvent: Event;
}

/** dnd-kit's screen reader texts. */
export interface DndAccessibility {
	announcements?: {
		onDragStart?: (event: DndEvent) => string | undefined;
		onDragOver?: (event: DndEvent) => string | undefined;
		onDragEnd?: (event: DndEvent) => string | undefined;
		onDragCancel?: (event: DndEvent) => string | undefined;
	};
	screenReaderInstructions?: { draggable?: string };
}

export type SortableStrategy = "vertical" | "horizontal" | "grid";

export interface SortableMoveEvent {
	event: DndEvent;
	activeIndex: number;
	overIndex: number;
}

export interface SortableProps<T = any> extends BaseProps {
	/** Items: a plain array seeds them, a thunk drives them, `[state, key]` binds them (written on every reorder). */
	value?: Controllable<T[]>;
	/** Two-way binding, as every value control takes. */
	bind?: BindTuple;
	/** Initial items when uncontrolled. */
	defaultValue?: T[];
	/** Unique id of an item; matches its SortableItem `value`. */
	getItemValue: (item: T) => string | number;
	onValueChange?: (items: T[]) => void;
	/** Replaces the built-in reorder: you apply the move. */
	onMove?: (move: SortableMoveEvent) => void;
	/** Once per drop that changed the order. */
	onValueCommit?: (items: T[], meta: SortableMoveEvent & { previousValue: T[] }) => void;
	strategy?: SortableStrategy;
	onDragStart?: (event: DndEvent) => void;
	onDragEnd?: (event: DndEvent) => void;
	onDragCancel?: (event: DndEvent) => void;
	accessibility?: DndAccessibility;
	modifiers?: unknown[];
}

/** The root returns a fragment: itself, then dnd-kit's hidden instructions and live region. */
export function Sortable<T = any>(props: SortableProps<T>, ...children: Renderable[]): DocumentFragment;

export interface SortableItemProps extends BaseProps {
	/** The id `getItemValue` returns for this item. */
	value: string | number;
	disabled?: boolean;
}

export const SortableItem: QsComponent<SortableItemProps>;

export interface SortableItemHandleProps extends BaseProps {
	/** Grab/grabbing cursor. Default true. */
	cursor?: boolean;
}

export const SortableItemHandle: QsComponent<SortableItemHandleProps>;

export interface SortableOverlayProps {
	class?: BaseProps["class"];
}

/** The drag preview: children, or `({ value }) => children`. */
export function SortableOverlay(props: SortableOverlayProps, ...children: Array<Renderable | ((args: { value: string }) => Renderable)>): HTMLTemplateElement;
export function SortableOverlay(...children: Array<Renderable | ((args: { value: string }) => Renderable)>): HTMLTemplateElement;
