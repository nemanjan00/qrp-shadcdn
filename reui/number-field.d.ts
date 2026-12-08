/** NumberField — numeric input with steppers and a scrub area (ReUI, MIT, Keenthemes). */

import type { Renderable } from "@nemanjan00/qrp";
import type { BaseProps, BindTuple, ClassValue, Controllable, MaybeThunk, QsComponent } from "../index.js";

export type NumberFieldSize = "sm" | "default" | "lg";

export interface NumberFieldProps extends BaseProps {
	/** The value (null when empty): plain, thunk, or a `[state, key]` tuple. */
	value?: Controllable<number | null>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	defaultValue?: number | null;
	/** Called on every change (typing, keys, buttons, scrubbing). */
	onValueChange?: (value: number | null) => void;
	/** Called when a change is committed: blur, key step, button / scrub release. */
	onValueCommit?: (value: number | null) => void;
	min?: number;
	max?: number;
	/** Arrow keys and buttons. Default 1. */
	step?: number | "any";
	/** With Alt. Default 0.1. */
	smallStep?: number;
	/** With Shift. Default 10. */
	largeStep?: number;
	/** Intl.NumberFormat options for display and parsing. */
	format?: Intl.NumberFormatOptions;
	locale?: string;
	/** Snap stepped values to multiples of the step. */
	snapOnStep?: boolean;
	/** Don't clamp typed values to min/max. */
	allowOutOfRange?: boolean;
	disabled?: MaybeThunk<boolean>;
	readOnly?: MaybeThunk<boolean>;
	required?: MaybeThunk<boolean>;
	/** Name of the hidden form input. */
	name?: string;
	/** Id of the text input (labels point at it). */
	id?: string;
	size?: NumberFieldSize;
}

/** Returns a fragment: the field, then a hidden `type="number"` input. */
export function NumberField(props: NumberFieldProps, ...children: Renderable[]): DocumentFragment;
export function NumberField(...children: Renderable[]): DocumentFragment;

export const NumberFieldGroup: QsComponent<{ size?: NumberFieldSize }>;
export const NumberFieldInput: QsComponent<{ size?: NumberFieldSize }, HTMLInputElement>;
export const NumberFieldIncrement: QsComponent<{ size?: NumberFieldSize; disabled?: MaybeThunk<boolean> }, HTMLButtonElement>;
export const NumberFieldDecrement: QsComponent<{ size?: NumberFieldSize; disabled?: MaybeThunk<boolean> }, HTMLButtonElement>;
export const NumberFieldScrubArea: QsComponent<{ label: Renderable; direction?: "horizontal" | "vertical"; pixelSensitivity?: number }>;

/** Parse a (possibly formatted) number in `locale`; null when it isn't one. */
export function parseNumber(text: string, locale?: string, format?: Intl.NumberFormatOptions): number | null;
export function numberFieldGroupVariants(props?: { size?: MaybeThunk<NumberFieldSize>; class?: ClassValue }): string | (() => string);
export function numberFieldButtonVariants(props?: { size?: MaybeThunk<NumberFieldSize>; class?: ClassValue }): string | (() => string);
export function numberFieldInputVariants(props?: { size?: MaybeThunk<NumberFieldSize>; class?: ClassValue }): string | (() => string);
