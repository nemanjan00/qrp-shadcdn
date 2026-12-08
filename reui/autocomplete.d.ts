/** Autocomplete — a text input with filtered suggestions (ReUI, MIT, Keenthemes; Base UI's Autocomplete). */

import type { Renderable } from "@nemanjan00/qrp";
import type { BaseProps, BindTuple, ClassValue, Controllable, MaybeThunk, QsComponent } from "../index.js";

export type AutocompleteSize = "sm" | "default" | "lg";

export interface AutocompleteProps {
	/** Suggestions for the list's render function; `{ items: [...] }` objects are groups. */
	items?: MaybeThunk<any[]>;
	/** The input text: value, thunk, or `[state, key]`. */
	value?: Controllable<string>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	defaultValue?: string;
	/** Called on typing and on picking a suggestion. */
	onValueChange?: (value: string) => void;
	/** Text for an object item (used for filtering and to fill the input). */
	itemToStringValue?: (item: any) => string;
	/** Custom match, or `null` to show `items` unfiltered. Default: case/accent-insensitive "contains". */
	filter?: ((item: any, query: string, toString: (item: any) => string) => boolean) | null;
	/** Highlight the first match while typing (Enter picks it). */
	autoHighlight?: boolean;
	/** Open the list when the input is clicked. */
	openOnInputClick?: boolean;
	disabled?: boolean;
	/** Name of the hidden form input. */
	name?: string;
	open?: Controllable<boolean>;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
}

/** Renders no element: returns the input part (and a hidden form input); the content opens in a portal. */
export function Autocomplete(props: AutocompleteProps, ...children: Renderable[]): DocumentFragment;

export interface AutocompleteInputProps extends BaseProps {
	size?: AutocompleteSize;
	/** Chevron button that toggles the list. */
	showTrigger?: boolean;
	/** × button, shown while there is text. */
	showClear?: boolean;
	placeholder?: string;
	id?: string;
}

export const AutocompleteInput: QsComponent<AutocompleteInputProps>;
export const AutocompleteTrigger: QsComponent;
export const AutocompleteClear: QsComponent;
export const AutocompleteValue: QsComponent;
export const AutocompleteStatus: QsComponent;
export const AutocompletePortal: QsComponent;
export const AutocompleteBackdrop: QsComponent;
export const AutocompletePositioner: QsComponent;

export interface AutocompleteContentProps extends BaseProps {
	side?: "top" | "bottom" | "left" | "right";
	align?: "start" | "center" | "end";
	sideOffset?: number;
	alignOffset?: number;
	showBackdrop?: boolean;
}

export const AutocompleteContent: QsComponent<AutocompleteContentProps>;

export interface AutocompleteListProps extends BaseProps {
	/** Classes for the scroll area around the list. */
	scrollAreaClassName?: string;
}

/** `AutocompleteList(render)` renders `render(item, index)` per matching item; or pass items as children. */
export function AutocompleteList(props: AutocompleteListProps, render: (item: any, index: number) => Renderable): HTMLElement;
export function AutocompleteList(render: (item: any, index: number) => Renderable): HTMLElement;
export function AutocompleteList(props: AutocompleteListProps, ...children: Renderable[]): HTMLElement;
export function AutocompleteList(...children: Renderable[]): HTMLElement;

/** `AutocompleteCollection(render)` inside an AutocompleteGroup. */
export function AutocompleteCollection(render: (item: any, index: number) => Renderable): HTMLElement;

export const AutocompleteRow: QsComponent;

export interface AutocompleteItemProps extends BaseProps {
	/** What fills the input when picked: a string, or an object with `itemToStringValue`. */
	value?: any;
	disabled?: boolean;
}

export const AutocompleteItem: QsComponent<AutocompleteItemProps>;

export interface AutocompleteGroupProps extends BaseProps {
	/** The group's (already filtered) items, for its AutocompleteCollection. */
	items?: MaybeThunk<any[]>;
}

export const AutocompleteGroup: QsComponent<AutocompleteGroupProps>;
export const AutocompleteGroupLabel: QsComponent;
export const AutocompleteEmpty: QsComponent;
export const AutocompleteArrow: QsComponent;
export const AutocompleteSeparator: QsComponent;
export function autocompleteInputVariants(props?: { size?: MaybeThunk<AutocompleteSize>; class?: ClassValue }): string | (() => string);
