/** SignaturePad — pressure and velocity ink with undo, form fields and export (ReUI, MIT, Keenthemes). */

import type { BaseProps, ClassValue, Controllable, MaybeThunk, QsComponent } from "../index.js";

/** CSS pixels from the area's top-left corner, and the ink diameter there. */
export type SignaturePadPoint = [x: number, y: number, size: number];

export interface SignaturePadStroke {
	points: SignaturePadPoint[];
	/** Recorded only when the pad has a `color`; otherwise the ink follows `currentColor`. */
	color?: string;
}

export type SignaturePadPointerType = "mouse" | "pen" | "touch";
/** `auto` reads pen pressure and falls back to speed for mouse and touch. */
export type SignaturePadSizing = "auto" | "pressure" | "velocity";
/** Data URLs for the image formats, the raw strokes for `json`. */
export type SignaturePadFormat = "png" | "jpeg" | "svg" | "json";
export type SignaturePadAreaVariant = "default" | "muted" | "ghost";
export type SignaturePadControlsPosition = "top-start" | "top-end" | "bottom-start" | "bottom-end";

export interface SignaturePadExportOptions {
	/** A fixed frame from the area's origin. Without both, the image is cropped to the ink. */
	width?: number;
	height?: number;
	/** Space kept around the ink when cropping. Default 8. */
	padding?: number;
	/** `false` keeps the area's origin instead of cropping to the ink. */
	crop?: boolean;
	/** Ink for strokes without a color of their own. Default black. */
	color?: string;
	background?: string;
	/** Raster only: pixels per CSS pixel. Default 2. */
	scale?: number;
	/** Raster only. */
	type?: "image/png" | "image/jpeg" | "image/webp";
	quality?: number;
}

export interface SignaturePadApi {
	readonly strokes: SignaturePadStroke[];
	readonly isEmpty: boolean;
	readonly isDrawing: boolean;
	readonly canUndo: boolean;
	readonly canRedo: boolean;
	readonly disabled: boolean;
	readonly readOnly: boolean;
	clear(): void;
	undo(): void;
	redo(): void;
	/** Focuses the drawing area. */
	focus(): void;
	toSVG(options?: SignaturePadExportOptions): string;
	toDataURL(options?: SignaturePadExportOptions): string;
	toBlob(options?: SignaturePadExportOptions): Promise<Blob | null>;
	serialize(format?: SignaturePadFormat, options?: SignaturePadExportOptions): string;
}

export interface SignaturePadProps extends BaseProps {
	/** Strokes are compared by content, so a copy keeps undo; a different value from outside clears it. */
	value?: Controllable<SignaturePadStroke[]>;
	defaultValue?: SignaturePadStroke[];
	/** Once per finished stroke, and on clear, undo and redo. Never per pointer move. */
	onValueChange?: (value: SignaturePadStroke[]) => void;
	onStrokeStart?: (details: { pointerType: SignaturePadPointerType }) => void;
	onStrokeEnd?: (stroke: SignaturePadStroke) => void;
	/** Called with the pad's API (as Carousel's `setApi`). */
	setApi?: (api: SignaturePadApi) => void;
	/** Alias of `setApi`: called with the API, or a `{ current }` box that receives it. */
	apiRef?: ((api: SignaturePadApi) => void) | { current: SignaturePadApi | null };
	/** Any CSS color. Unset, the ink follows the area's text color. */
	color?: MaybeThunk<string | undefined>;
	/** Ink diameter range in CSS pixels. Defaults 0.8 and 3.2. */
	minWidth?: MaybeThunk<number>;
	maxWidth?: MaybeThunk<number>;
	/** 0 is raw input; higher trades a little lag for smoother curves. Default 0.5. */
	smoothing?: MaybeThunk<number>;
	sizing?: MaybeThunk<SignaturePadSizing>;
	/** Accept only these pointers, e.g. `["pen"]` to ignore a resting palm. */
	pointerTypes?: MaybeThunk<SignaturePadPointerType[] | undefined>;
	disabled?: MaybeThunk<boolean>;
	readOnly?: MaybeThunk<boolean>;
	/** Submits the signature with a native form under this name. */
	name?: MaybeThunk<string | undefined>;
	form?: MaybeThunk<string | undefined>;
	required?: MaybeThunk<boolean>;
	/** What the form field carries. Default "svg". */
	format?: MaybeThunk<SignaturePadFormat>;
}

export interface SignaturePadControlProps extends BaseProps {
	variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
	size?: "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg";
	disabled?: MaybeThunk<boolean>;
}

export interface SignaturePadSaveProps extends SignaturePadControlProps {
	/** Default "png". */
	format?: SignaturePadFormat;
	options?: SignaturePadExportOptions;
	onSave?: (value: string, strokes: SignaturePadStroke[]) => void;
}

export interface SignaturePadPreviewProps extends BaseProps {
	strokes: MaybeThunk<SignaturePadStroke[]>;
	/** Default 4. */
	padding?: number;
	color?: MaybeThunk<string | undefined>;
}

export const SignaturePad: QsComponent<SignaturePadProps>;
export const SignaturePadArea: QsComponent<{ variant?: SignaturePadAreaVariant }>;
export const SignaturePadGuide: QsComponent;
/** Shown only while the pad is empty and nobody is drawing. */
export function SignaturePadPlaceholder(props?: BaseProps, ...children: unknown[]): unknown;
export function SignaturePadPlaceholder(...children: unknown[]): unknown;
export const SignaturePadControls: QsComponent<{ position?: SignaturePadControlsPosition }>;
export const SignaturePadClear: QsComponent<SignaturePadControlProps, HTMLButtonElement>;
export const SignaturePadUndo: QsComponent<SignaturePadControlProps, HTMLButtonElement>;
export const SignaturePadRedo: QsComponent<SignaturePadControlProps, HTMLButtonElement>;
export const SignaturePadSave: QsComponent<SignaturePadSaveProps, HTMLButtonElement>;
/** An inline SVG of the strokes; `null` (or nothing, for a thunk) while there are none. */
export function SignaturePadPreview(props: SignaturePadPreviewProps): unknown;

/** The pad's API from inside its tree, or `null` outside a SignaturePad. */
export function useSignaturePad(node: Node): SignaturePadApi | null;
export function getSignaturePadStrokePath(stroke: SignaturePadStroke): string;
export function getSignaturePadBounds(strokes: SignaturePadStroke[]): { x: number; y: number; width: number; height: number } | null;
export function serializeSignaturePad(strokes: SignaturePadStroke[], format?: SignaturePadFormat, options?: SignaturePadExportOptions): string;
export function signaturePadToSVG(strokes: SignaturePadStroke[], options?: SignaturePadExportOptions): string;
export function signaturePadToDataURL(strokes: SignaturePadStroke[], options?: SignaturePadExportOptions): string;
export function signaturePadToBlob(strokes: SignaturePadStroke[], options?: SignaturePadExportOptions): Promise<Blob | null>;
export function signaturePadButtonVariants(props?: {
	variant?: MaybeThunk<SignaturePadControlProps["variant"]>;
	size?: MaybeThunk<SignaturePadControlProps["size"]>;
	class?: ClassValue;
}): string | (() => string);
