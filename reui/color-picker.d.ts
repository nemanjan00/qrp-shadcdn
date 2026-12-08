/** Color Picker — area, sliders, wheel, fields, swatches and eye dropper (ReUI, MIT, Keenthemes). */

import type { BaseProps, BindTuple, ButtonProps, Controllable, MaybeThunk, OpenProps, PlacementProps, QsComponent, QsRoot } from "../index.js";

/** How a value is written: what `onValueChange` emits and what the fields show. */
export type ColorPickerFormat = "hex" | "rgb" | "hsl" | "hsb" | "oklch";

/** Where channels live. HSB is `hsv` here. */
export type ColorPickerColorSpace = "rgb" | "hsl" | "hsv" | "oklch";

export type ColorPickerChannel = "hue" | "saturation" | "brightness" | "lightness" | "chroma" | "red" | "green" | "blue" | "alpha";

/**
 * A parsed color. rgb runs 0 to 255; hsl and hsv take hue 0 to 360 and the
 * rest 0 to 100; oklch takes lightness 0 to 100, chroma 0 to 0.4 and hue 0 to
 * 360. Alpha is 0 to 1.
 */
export interface ColorPickerColor {
	space: ColorPickerColorSpace;
	channels: readonly [number, number, number] | readonly number[];
	alpha: number;
}

export interface ColorPickerLabels {
	placeholder: string;
	panelLabel: string;
	openPicker: string;
	area: string;
	hue: string;
	saturation: string;
	brightness: string;
	lightness: string;
	chroma: string;
	red: string;
	green: string;
	blue: string;
	alpha: string;
	hex: string;
	format: string;
	eyeDropper: string;
	copy: string;
	copied: string;
	clear: string;
	swatches: string;
}

export interface ColorPickerFunctions {
	/** Names a color for screen readers. */
	getColorName: (color: ColorPickerColor) => string;
}

export interface ColorPickerI18nConfig {
	labels: ColorPickerLabels;
	functions: ColorPickerFunctions;
}

export interface ColorPickerI18nOverrides {
	labels?: Partial<ColorPickerLabels>;
	functions?: Partial<ColorPickerFunctions>;
}

export type ColorPickerSwatchInput = string | { value: string; label?: string };

export interface ColorPickerProps extends OpenProps {
	/** Any color `parseColor` reads; `null` is empty. A `[state, key]` tuple is written on change. */
	value?: Controllable<string | null>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	defaultValue?: string | null;
	/** Every change, a drag included, with the value in `format`. */
	onValueChange?: (value: string | null) => void;
	/** Once an interaction ends: a drag released, a key, a field, a swatch. */
	onValueCommit?: (value: string | null) => void;
	format?: ColorPickerFormat;
	/** Adds the opacity slider and field, and lets the value carry alpha. */
	alpha?: boolean;
	/** Preset colors under the default panel. */
	swatches?: MaybeThunk<string[]>;
	disabled?: MaybeThunk<boolean>;
	readOnly?: MaybeThunk<boolean>;
	invalid?: MaybeThunk<boolean>;
	/** Submits the value with a native form under this name. */
	name?: string;
	form?: string;
	required?: boolean;
	/** Called with the hidden form field. */
	inputRef?: (input: HTMLInputElement) => void;
	/** Lands on the trigger or the input. */
	id?: string;
	"aria-label"?: string;
	"aria-labelledby"?: string;
	"aria-describedby"?: string;
	i18n?: ColorPickerI18nOverrides;
	/** Placeholder of the default trigger. */
	placeholder?: string;
}

/** The root: renders its children (or a trigger and a popover) in a fragment. */
export const ColorPicker: QsRoot<ColorPickerProps & BaseProps>;

export interface ColorPickerApi {
	readonly value: string | null;
	readonly color: ColorPickerColor | null;
	readonly format: ColorPickerFormat;
	readonly open: boolean;
	setOpen(open: boolean): void;
	/** Commits any color `parseColor` reads; `null` or `""` clears. */
	setValue(value: string | null): void;
	clear(): void;
	/** Binds the API to the picker above `node`; returns `node`. */
	bind<N extends Node>(node: N): N;
}

/** The picker's state for custom parts; call `bind(node)` with an element inside the picker. */
export function useColorPicker(): ColorPickerApi;

export const ColorPickerSwatch: QsComponent<{ color?: MaybeThunk<string | null>; shape?: "square" | "circle" }>;
export const ColorPickerValue: QsComponent<{ placeholder?: string }>;
export const ColorPickerTrigger: QsComponent<ButtonProps & { placeholder?: string }, HTMLButtonElement>;
export const ColorPickerInput: QsComponent<{ placeholder?: string }>;
export const ColorPickerContent: QsComponent<PlacementProps>;
export const ColorPickerPanel: QsComponent;
export const ColorPickerArea: QsComponent;
export const ColorPickerSlider: QsComponent<{ channel: ColorPickerChannel; colorSpace?: ColorPickerColorSpace; orientation?: "horizontal" | "vertical" }>;
export const ColorPickerWheel: QsComponent;
/** `null` where the browser has no EyeDropper. */
export function ColorPickerEyeDropper(props?: ButtonProps & BaseProps, ...children: unknown[]): HTMLButtonElement | null;
export const ColorPickerCopy: QsComponent<ButtonProps & { format?: ColorPickerFormat }, HTMLButtonElement>;
export const ColorPickerClear: QsComponent<ButtonProps, HTMLButtonElement>;
export const ColorPickerChannelInput: QsComponent<{ channel: ColorPickerChannel | "hex"; colorSpace?: ColorPickerColorSpace }, HTMLInputElement>;
export const ColorPickerFields: QsComponent<{
	/** The format shown: a plain value seeds it, a thunk drives it, `[state, "key"]` binds it. It never changes what `onValueChange` emits. */
	format?: Controllable<ColorPickerFormat>;
	defaultFormat?: ColorPickerFormat;
	onFormatChange?: (format: ColorPickerFormat) => void;
	/** The formats in the menu. One format hides the menu. */
	formats?: ColorPickerFormat[];
}>;
export const ColorPickerSwatches: QsComponent<{ colors?: MaybeThunk<ColorPickerSwatchInput[]>; shape?: "square" | "circle" }>;
export const ColorPickerSwatchItem: QsComponent<{ value: string; label?: string; disabled?: boolean }>;

export const COLOR_PICKER_FORMATS: ColorPickerFormat[];
export const DEFAULT_COLOR_PICKER_I18N: ColorPickerI18nConfig;
export function mergeColorPickerI18n(overrides?: ColorPickerI18nOverrides): ColorPickerI18nConfig;
/** Reads hex, named colors, rgb(), hsl(), hwb(), lab(), lch(), oklab(), oklch(), color(), hsb()/hsv(); `null` otherwise. */
export function parseColor(input: string | null | undefined): ColorPickerColor | null;
export function formatColor(color: ColorPickerColor, format: ColorPickerFormat): string;
export function isColorInSrgb(color: ColorPickerColor): boolean;
/** WCAG 2 contrast ratio, 1 to 21; `null` when either color does not parse. */
export function getContrastRatio(foreground: string | ColorPickerColor, background: string | ColorPickerColor): number | null;
/** `light` on a dark background, `dark` on a light one; `null` when it does not parse. */
export function getForegroundColor(background: string | ColorPickerColor, options?: { light?: string; dark?: string }): string | null;
