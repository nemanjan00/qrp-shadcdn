/** TimePicker — hour, minute, second and AM/PM columns in a popover or inline (ReUI, MIT, Keenthemes). */

import type { BaseProps, BindTuple, Controllable, MaybeThunk, QsComponent, Renderable } from "../index.js";

/** A time of day. `hour` runs from 0 to 23 whatever the hour cycle. */
export interface TimePickerTime {
	hour: number;
	minute: number;
	second: number;
}

export type TimePickerGranularity = "hour" | "minute" | "second";
export type TimePickerHourCycle = 12 | 24;
export type TimePickerPeriod = "am" | "pm";
/** Where AM/PM goes: after the time in English, before it in Chinese, Japanese and Korean. */
export type TimePickerPeriodPosition = "start" | "end";
export type TimePickerUnit = "hour" | "minute" | "second";
export type TimePickerColumnType = TimePickerUnit | "period";

export interface TimePickerLabels {
	placeholder: string;
	hour: string;
	minute: string;
	second: string;
	period: string;
	am: string;
	pm: string;
	now: string;
	clear: string;
	confirm: string;
	panelLabel: string;
	openPicker: string;
}

export interface TimePickerFormatContext {
	hourCycle: TimePickerHourCycle;
	granularity: TimePickerGranularity;
	periodPosition: TimePickerPeriodPosition;
	labels: TimePickerLabels;
	formatSegment: TimePickerFunctions["formatSegment"];
}

export interface TimePickerFunctions {
	/** Option text in the columns. In 12-hour time the hour arrives as 1 to 12. */
	formatSegment: (value: number, unit: TimePickerUnit) => string;
	/** The value as the trigger and the input show it. */
	formatValue: (time: TimePickerTime, context: TimePickerFormatContext) => string;
}

export interface TimePickerI18nConfig {
	labels: TimePickerLabels;
	functions: TimePickerFunctions;
}

export interface TimePickerI18nOverrides {
	labels?: Partial<TimePickerLabels>;
	functions?: Partial<TimePickerFunctions>;
}

export interface TimePickerApi {
	/** The committed value in the value format, or `null`. */
	readonly value: string | null;
	readonly time: TimePickerTime | null;
	readonly open: boolean;
	setOpen(open: boolean): void;
	/** Commits a value as given, with no snapping and no draft. */
	setValue(value: string | null): void;
	now(): void;
	clear(): void;
	/** Commits a pending draft and closes the popover. */
	confirm(): void;
}

export interface TimePickerProps {
	/** `HH:mm` or `HH:mm:ss` in 24-hour time; `null` is empty. */
	value?: Controllable<string | null>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	defaultValue?: string | null;
	onValueChange?: (value: string | null) => void;
	open?: Controllable<boolean>;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	hourCycle?: MaybeThunk<TimePickerHourCycle>;
	granularity?: MaybeThunk<TimePickerGranularity>;
	periodPosition?: MaybeThunk<TimePickerPeriodPosition>;
	hourStep?: MaybeThunk<number>;
	minuteStep?: MaybeThunk<number>;
	secondStep?: MaybeThunk<number>;
	/** Earliest selectable time, inclusive. After `max`, the window runs overnight. */
	min?: MaybeThunk<string | undefined>;
	/** Latest selectable time, inclusive. */
	max?: MaybeThunk<string | undefined>;
	/** Marks single times unavailable; runs per candidate time. */
	isTimeDisabled?: (value: string, time: TimePickerTime) => boolean;
	/** Picks, Now and Clear stay a draft until OK; closing discards them. */
	requireConfirm?: MaybeThunk<boolean>;
	/** Fade a column's ends while rows are scrolled out there. Default true. */
	fade?: MaybeThunk<boolean>;
	disabled?: MaybeThunk<boolean>;
	readOnly?: MaybeThunk<boolean>;
	invalid?: MaybeThunk<boolean>;
	/** Submits the value with a native form under this name. */
	name?: string;
	form?: string;
	required?: boolean;
	/** The hidden form field. */
	inputRef?: (node: HTMLInputElement) => void;
	/** Lands on the trigger or the input. */
	id?: string;
	"aria-label"?: string;
	"aria-labelledby"?: string;
	"aria-describedby"?: string;
	i18n?: MaybeThunk<TimePickerI18nOverrides | undefined>;
	/** Without children the picker renders a trigger and a popover; these reach the trigger. */
	placeholder?: string;
	class?: string;
}

export interface TimePickerButtonProps extends BaseProps {
	variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
	size?: "default" | "xs" | "sm" | "lg" | "icon" | "icon-xs" | "icon-sm" | "icon-lg";
}

/** A deferred part: it renders once the TimePicker around it is known. */
export type TimePickerPart = Renderable;

export interface TimePickerPartFn<P> {
	(props: P, ...children: Renderable[]): TimePickerPart;
	(...children: Renderable[]): TimePickerPart;
}

export function TimePicker(props: TimePickerProps, ...children: Renderable[]): DocumentFragment | Renderable[];
export const TimePickerValue: TimePickerPartFn<BaseProps & { placeholder?: string }>;
export const TimePickerTrigger: TimePickerPartFn<TimePickerButtonProps & { placeholder?: string }>;
export const TimePickerInput: TimePickerPartFn<BaseProps & { placeholder?: string }>;
export const TimePickerContent: TimePickerPartFn<BaseProps & {
	side?: "top" | "right" | "bottom" | "left";
	align?: "start" | "center" | "end";
	sideOffset?: number;
	alignOffset?: number;
}>;
export const TimePickerPanel: TimePickerPartFn<BaseProps>;
export const TimePickerColumns: TimePickerPartFn<BaseProps>;
export const TimePickerColumn: TimePickerPartFn<BaseProps & { type: TimePickerColumnType; label?: MaybeThunk<string> }>;
export const TimePickerFooter: TimePickerPartFn<BaseProps>;
export const TimePickerNow: TimePickerPartFn<TimePickerButtonProps>;
export const TimePickerClear: TimePickerPartFn<TimePickerButtonProps>;
export const TimePickerConfirm: TimePickerPartFn<TimePickerButtonProps>;

export const DEFAULT_TIME_PICKER_I18N: Readonly<TimePickerI18nConfig>;
export function mergeTimePickerI18n(overrides?: TimePickerI18nOverrides): TimePickerI18nConfig;
export function parseTimeValue(value: string | null | undefined): TimePickerTime | null;
export function formatTimeValue(time: TimePickerTime, granularity?: TimePickerGranularity): string;
export function parseTimeInput(text: string, options?: {
	hourCycle?: TimePickerHourCycle;
	period?: TimePickerPeriod;
	labels?: Pick<TimePickerLabels, "am" | "pm">;
}): TimePickerTime | null;
/** The picker's API from inside its tree, or `null` outside a TimePicker. */
export function useTimePicker(node: Node): TimePickerApi | null;
