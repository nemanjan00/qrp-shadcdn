/** Kanban — a board of sortable columns whose items move between them (ReUI, MIT, Keenthemes). */

import type { BaseProps, BindTuple, Controllable, QsComponent } from "../index.js";
import type { Renderable } from "@nemanjan00/qrp";
import type { DndAccessibility, DndEvent } from "./sortable.js";

export interface KanbanMoveEvent {
	event: DndEvent;
	activeContainer: string;
	activeIndex: number;
	overContainer: string;
	overIndex: number;
}

export interface KanbanCommitMeta<T> extends KanbanMoveEvent {
	kind: "item" | "column";
	previousValue: Record<string, T[]>;
}

export interface KanbanProps<T = any> extends BaseProps {
	/** `{ [column]: items[] }`: a plain object seeds it, a thunk drives it, `[state, key]` binds it. */
	value?: Controllable<Record<string, T[]>>;
	/** Two-way binding, as every value control takes. */
	bind?: BindTuple;
	/** Initial columns when uncontrolled. */
	defaultValue?: Record<string, T[]>;
	/** Unique id of an item; matches its KanbanItem `value`. */
	getItemValue: (item: T) => string | number;
	/** Every live-preview move while dragging. */
	onValueChange?: (columns: Record<string, T[]>) => void;
	/** Takes over item moves: you apply them. */
	onMove?: (move: KanbanMoveEvent) => void;
	/** Once per drop that changed the board. */
	onValueCommit?: (columns: Record<string, T[]>, meta: KanbanCommitMeta<T>) => void;
	/** Escape puts the board back as it was. */
	restoreOnCancel?: boolean;
	onDragStart?: (event: DndEvent) => void;
	onDragEnd?: (event: DndEvent) => void;
	onDragCancel?: (event: DndEvent) => void;
	accessibility?: DndAccessibility;
	modifiers?: unknown[];
}

/** The root returns a fragment: itself, then dnd-kit's hidden instructions and live region. */
export function Kanban<T = any>(props: KanbanProps<T>, ...children: Renderable[]): DocumentFragment;

export const KanbanBoard: QsComponent<{}>;

export interface KanbanColumnProps extends BaseProps {
	/** The column key in `value`. */
	value: string;
	disabled?: boolean;
}

export const KanbanColumn: QsComponent<KanbanColumnProps>;

export interface KanbanHandleProps extends BaseProps {
	/** Grab cursor. Default true. */
	cursor?: boolean;
}

export interface KanbanColumnHandleProps extends KanbanHandleProps {
	/** Build the handle element yourself (e.g. a Button) from the handle's props. */
	render?: (props: Record<string, unknown>, ...children: Renderable[]) => Element;
}

export const KanbanColumnHandle: QsComponent<KanbanColumnHandleProps>;

export interface KanbanItemProps extends BaseProps {
	/** The id `getItemValue` returns for this item. */
	value: string | number;
	disabled?: boolean;
}

export const KanbanItem: QsComponent<KanbanItemProps>;
export const KanbanItemHandle: QsComponent<KanbanHandleProps>;

export interface KanbanColumnContentProps extends BaseProps {
	/** The column key in `value`. */
	value: string;
}

export const KanbanColumnContent: QsComponent<KanbanColumnContentProps>;

export interface KanbanOverlayProps {
	class?: BaseProps["class"];
}

type KanbanOverlayChild = Renderable | ((args: { value: string; variant: "column" | "item" }) => Renderable);

/** The drag preview: children, or `({ value, variant }) => children`. */
export function KanbanOverlay(props: KanbanOverlayProps, ...children: KanbanOverlayChild[]): HTMLTemplateElement;
export function KanbanOverlay(...children: KanbanOverlayChild[]): HTMLTemplateElement;
