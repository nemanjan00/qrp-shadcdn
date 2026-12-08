/**
 * EventCalendar — month / week / day / N-days / agenda / resource views over
 * one event store, with drag to move, resize and drag-to-create, recurrence
 * (an RRULE subset), time zones and i18n (ReUI, MIT, Keenthemes).
 */

import type { BaseProps, Controllable, MaybeThunk, QsComponent } from "../index.js";
import type { Renderable } from "@nemanjan00/qrp";
import type { Context } from "@nemanjan00/qrp/context";
import type { Locale } from "date-fns";

type Child = Renderable | Node | string | number | null | undefined | false;

export type EventCalendarEventId = string;
export type CalendarView = "month" | "week" | "day" | "days" | "agenda" | "resource";
export type EventCalendarWeekday = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";

/** A column in the resource view; `children` nest as groups (leaves become columns). */
export interface EventCalendarResource {
	id: string;
	title: string;
	color?: string;
	children?: EventCalendarResource[];
}

/** Half-open: `start` inclusive, `end` exclusive. */
export interface EventCalendarDateRange {
	start: Date;
	end: Date;
}

/** The supported RRULE subset. */
export interface EventCalendarRecurrenceRule {
	freq: "daily" | "weekly" | "monthly" | "yearly";
	interval?: number;
	count?: number;
	until?: Date;
	byWeekday?: Array<EventCalendarWeekday | { day: EventCalendarWeekday; ordinal: number }>;
	byMonthDay?: number[];
	byMonth?: number[];
	weekStart?: EventCalendarWeekday;
	exDates?: Date[];
	rDates?: Date[];
}

export interface CalendarEvent<TData = unknown> {
	id: EventCalendarEventId;
	title: string;
	start: Date;
	/** Exclusive. An all-day event ending at the next midnight covers one day. */
	end: Date;
	allDay?: boolean;
	recurrence?: EventCalendarRecurrenceRule | string;
	recurringEventId?: EventCalendarEventId;
	originalStart?: Date;
	/** Any CSS colour (`var(--color-blue-500)`); drives the chip tint. */
	color?: string;
	readOnly?: boolean;
	draggable?: boolean;
	resizable?: boolean;
	priority?: number;
	zIndex?: number;
	resourceId?: string;
	data?: TData;
}

/** One concrete instance of an event (recurring events expand into many). */
export interface EventCalendarOccurrence<TData = unknown> {
	key: string;
	eventId: EventCalendarEventId;
	event: CalendarEvent<TData>;
	start: Date;
	end: Date;
	allDay: boolean;
	isRecurring: boolean;
	recurrenceIndex?: number;
}

/** An occurrence clipped to one day (or one week row), with its layout. */
export interface EventCalendarSegment<TData = unknown> {
	occurrence: EventCalendarOccurrence<TData>;
	day: Date;
	isStart: boolean;
	isEnd: boolean;
	continuesBefore: boolean;
	continuesAfter: boolean;
	startMin?: number;
	endMin?: number;
	lane?: number;
	column?: number;
	columnCount?: number;
	columnSpan?: number;
	rowIndex?: number;
	colStart?: number;
	colSpan?: number;
}

export interface EventCalendarSelection {
	eventKeys: string[];
	slot: { start: Date; end: Date; allDay: boolean } | null;
}

export interface EventCalendarInteractions {
	drag: boolean;
	resize: boolean;
	selectSlot: boolean;
}

export interface EventCalendarViewSettings {
	weekends?: boolean;
	weekNumbers?: boolean;
	nowIndicator?: boolean;
	offDays?: boolean;
}

export interface EventCalendarDragState<TData = unknown> {
	kind: "move" | "resize-start" | "resize-end";
	occurrence: EventCalendarOccurrence<TData>;
	proposedStart: Date;
	proposedEnd: Date;
	proposedAllDay: boolean;
	proposedDayGranular: boolean;
	proposedResourceId?: string;
	valid: boolean;
}

export interface EventCalendarSlotDraft {
	start: Date;
	end: Date;
	allDay: boolean;
	view: CalendarView;
	resourceId?: string;
}

export interface EventCalendarSlotInfo {
	date: Date;
	end?: Date;
	allDay: boolean;
	view: CalendarView;
	resourceId?: string;
}

export interface EventCalendarRangeInfo {
	range: EventCalendarDateRange;
	activeRange: EventCalendarDateRange;
	view: CalendarView;
	date: Date;
	timeZone: string;
}

export interface EventCalendarProposedUpdate<TData = unknown> {
	event: CalendarEvent<TData>;
	occurrence: EventCalendarOccurrence<TData> | null;
	start: Date;
	end: Date;
	allDay: boolean;
	resourceId?: string;
	source: "drag" | "resize-start" | "resize-end" | "keyboard" | "api";
}

/** `false` rejects the update; an object adjusts it. */
export type EventCalendarUpdateResult = boolean | void | { start?: Date; end?: Date; allDay?: boolean };

export interface EventCalendarOffDaysConfig {
	weekendDays?: number[];
	dates?: Date[];
	isOffDay?: (day: Date) => boolean;
	className?: string;
}

/** Static UI strings, view names, date-fns formats and formatter functions. */
export interface EventCalendarI18n {
	labels: Record<string, any>;
	viewNames: Record<Exclude<CalendarView, "days">, string> & { days: (count: number) => string };
	formats: Record<string, string | undefined>;
	functions: {
		formatTitle: (view: CalendarView, ctx: { date: Date; activeRange: EventCalendarDateRange; visibleRange?: EventCalendarDateRange; locale?: Locale }) => string;
		formatEventTime: (start: Date, end: Date, allDay: boolean, opts?: { locale?: Locale }) => string;
		formatDayRange: (range: EventCalendarDateRange, opts?: { locale?: Locale }) => string;
		[name: string]: (...args: any[]) => any;
	};
}

/** Partial i18n: each section merges over the defaults. */
export interface EventCalendarI18nOverrides {
	labels?: Record<string, any>;
	viewNames?: Partial<EventCalendarI18n["viewNames"]>;
	formats?: Record<string, string | undefined>;
	functions?: Partial<EventCalendarI18n["functions"]>;
}

export interface EventCalendarRenderEventProps<TData = unknown> {
	occurrence: EventCalendarOccurrence<TData>;
	segment: EventCalendarSegment<TData>;
	view: CalendarView;
	isDragging: boolean;
	isSelected: boolean;
}

/** The headless store/state options (also accepted by `EventCalendar`). */
export interface EventCalendarOptions<TData = unknown> {
	events?: Controllable<CalendarEvent<TData>[]>;
	defaultEvents?: CalendarEvent<TData>[];
	onEventsChange?: (events: CalendarEvent<TData>[]) => void;
	view?: Controllable<CalendarView>;
	defaultView?: CalendarView;
	onViewChange?: (view: CalendarView) => void;
	date?: Controllable<Date>;
	defaultDate?: Date;
	onDateChange?: (date: Date) => void;
	/** Days shown by the "days" view. Default 3. */
	dayCount?: Controllable<number>;
	defaultDayCount?: number;
	onDayCountChange?: (count: number) => void;
	selection?: Controllable<EventCalendarSelection>;
	defaultSelection?: EventCalendarSelection;
	onSelectionChange?: (selection: EventCalendarSelection) => void;
	interactions?: Controllable<Partial<EventCalendarInteractions>>;
	defaultInteractions?: Partial<EventCalendarInteractions>;
	onInteractionsChange?: (interactions: EventCalendarInteractions) => void;
	viewSettings?: Controllable<EventCalendarViewSettings>;
	defaultViewSettings?: EventCalendarViewSettings;
	onViewSettingsChange?: (viewSettings: EventCalendarViewSettings) => void;
	loading?: MaybeThunk<boolean>;
	views?: MaybeThunk<CalendarView[]>;
	/** IANA zone all event math happens in. Default: the browser's. */
	timeZone?: MaybeThunk<string | undefined>;
	locale?: MaybeThunk<Locale | undefined>;
	weekStartsOn?: MaybeThunk<0 | 1 | 2 | 3 | 4 | 5 | 6>;
	dayStartHour?: MaybeThunk<number>;
	dayEndHour?: MaybeThunk<number>;
	slotDuration?: MaybeThunk<number>;
	snapDuration?: MaybeThunk<number>;
	agendaDayCount?: MaybeThunk<number>;
	fixedWeeks?: MaybeThunk<boolean>;
	showOutsideDays?: MaybeThunk<boolean>;
	i18n?: MaybeThunk<EventCalendarI18nOverrides | undefined>;
	resources?: MaybeThunk<EventCalendarResource[]>;
	weekendDays?: MaybeThunk<number[]>;
	activation?: MaybeThunk<Partial<typeof EVENT_CALENDAR_ACTIVATION>>;
	getEventPriority?: (event: CalendarEvent<TData>) => number;
	eventOrder?: (a: EventCalendarOccurrence<TData>, b: EventCalendarOccurrence<TData>) => number;
	/** Plug a full RRULE engine: occurrences of one event within a range. */
	getOccurrences?: (event: CalendarEvent<TData>, range: EventCalendarDateRange) => Array<{ start: Date; end: Date }>;
	onEventClick?: (occurrence: EventCalendarOccurrence<TData>, event: MouseEvent) => void;
	onEventDoubleClick?: (occurrence: EventCalendarOccurrence<TData>, event: MouseEvent) => void;
	onEventUpdate?: (update: EventCalendarProposedUpdate<TData>) => EventCalendarUpdateResult;
	canDropEvent?: (update: EventCalendarProposedUpdate<TData>) => boolean;
	onDragBlocked?: (info: { occurrence: EventCalendarOccurrence<TData>; kind: "move" | "resize" }) => void;
	onSlotClick?: (slot: EventCalendarSlotInfo) => void;
	onSelectSlot?: (slot: EventCalendarSlotDraft) => void;
	canSelectSlot?: (slot: EventCalendarSlotDraft) => boolean;
	onRangeChange?: (info: EventCalendarRangeInfo) => void;
	/** Return `false` to keep the "+N more" popover closed. */
	onMoreClick?: (day: Date, occurrences: EventCalendarOccurrence<TData>[], event: MouseEvent) => boolean | void;
}

/** Imperative api (`createEventCalendar().api`, or what `apiRef` receives). */
export interface EventCalendarApi<TData = unknown> {
	next(): void;
	prev(): void;
	today(): void;
	goTo(date: Date): void;
	setView(view: CalendarView, opts?: { dayCount?: number }): void;
	setDayCount(count: number): void;
	getEvents(): CalendarEvent<TData>[];
	getEvent(id: EventCalendarEventId): CalendarEvent<TData> | undefined;
	setEvents(events: CalendarEvent<TData>[]): void;
	addEvent(event: CalendarEvent<TData>): void;
	updateEvent(id: EventCalendarEventId, patch: Partial<CalendarEvent<TData>>): void;
	removeEvent(id: EventCalendarEventId): void;
	getOccurrences(range?: EventCalendarDateRange): EventCalendarOccurrence<TData>[];
	getOccurrencesForDay(day: Date): EventCalendarOccurrence<TData>[];
	findOverlapping(range: { start: Date; end: Date; excludeEventId?: EventCalendarEventId }): EventCalendarOccurrence<TData>[];
	select(partial: Partial<EventCalendarSelection>): void;
	selectEvent(key: string, opts?: { additive?: boolean }): void;
	clearSelection(): void;
	setInteractions(patch: Partial<EventCalendarInteractions>): void;
	setViewSettings(patch: EventCalendarViewSettings): void;
	getVisibleRange(): EventCalendarDateRange;
	getActiveRange(): EventCalendarDateRange;
	toZoned(date: Date): Date;
	scrollToTime(time: number | Date): void;
}

/** A calendar instance: api, reactive selectors and resolved settings. */
export interface EventCalendarInstance<TData = unknown> {
	api: EventCalendarApi<TData>;
	settings: () => Record<string, any>;
	sel: {
		view: () => CalendarView;
		date: () => Date;
		dayCount: () => number;
		events: () => CalendarEvent<TData>[];
		selection: () => EventCalendarSelection;
		interactions: () => EventCalendarInteractions;
		viewSettings: () => EventCalendarViewSettings;
		loading: () => boolean;
		visibleRange: () => EventCalendarDateRange;
		activeRange: () => EventCalendarDateRange;
		drag: () => EventCalendarDragState<TData> | null;
		slotDraft: () => EventCalendarSlotDraft | null;
		[name: string]: () => any;
	};
	getState: () => Record<string, any>;
	internals: Record<string, any>;
	options: EventCalendarOptions<TData>;
	viewConfig?: () => Record<string, any>;
}

/** A view renderer: `(calendar, props) => node`; swap them with `components`. */
export type EventCalendarViewComponent = (calendar: EventCalendarInstance<any>, props?: Record<string, any>) => Node;

/** Display props and render overrides read by the views. */
export interface EventCalendarViewConfig<TData = unknown> {
	/** Hour the time grid scrolls to on open. Default 7. */
	scrollToHour?: number;
	nowIndicator?: boolean;
	/** Minutes per time-gutter row. Default 60. */
	interval?: number;
	maxEventsPerCell?: number | "auto";
	showWeekNumbers?: boolean;
	enableShortcuts?: boolean;
	shortcutsScope?: "focus-within" | "document";
	scrollMode?: "contained" | "page";
	stickyNav?: boolean;
	todayClassName?: string;
	showDayAddButton?: boolean;
	scrollbars?: "custom" | "native";
	navButtonVariant?: string;
	navButtonSize?: string;
	offDays?: boolean | EventCalendarOffDaysConfig;
	classNames?: Record<string, string>;
	components?: Partial<Record<CalendarView, EventCalendarViewComponent>>;
	dayCountPresets?: number[];
	navTooltips?: false | { side?: "top" | "right" | "bottom" | "left"; delay?: number };
	eventTooltip?: boolean | { side?: "top" | "right" | "bottom" | "left"; delay?: number };
	compactEventMinutes?: number;
	morePopoverAlign?: "start" | "center" | "end";
	nowIndicatorInterval?: number;
	agendaSummaryMaxDots?: number;
	dayClassName?: (day: Date) => string | undefined;
	renderEvent?: (props: EventCalendarRenderEventProps<TData>) => Child | Child[];
	renderAgendaEvent?: (props: EventCalendarRenderEventProps<TData>) => Child | Child[];
	renderEventTooltip?: (props: { occurrence: EventCalendarOccurrence<TData>; segment: EventCalendarSegment<TData>; view: CalendarView; label: string }) => Child | Child[];
	renderDragPreview?: (props: Record<string, any>) => Child | Child[];
	renderMonthCell?: (props: Record<string, any>) => Child | Child[];
	renderDayColumnBackground?: (props: Record<string, any>) => Child | Child[];
	renderDayHeader?: (props: Record<string, any>) => Child | Child[];
	renderTimeGutterSlot?: (props: Record<string, any>) => Child | Child[];
	renderAllDaySection?: (props: Record<string, any>) => Child | Child[];
	renderMoreIndicator?: (props: { day: Date; count: number; segments: EventCalendarSegment<TData>[] }) => Child | Child[];
	renderMoreContent?: (props: { day: Date; segments: EventCalendarSegment<TData>[]; close: () => void }) => Child | Child[];
	renderNowIndicator?: (props: { time: Date }) => Child | Child[];
	renderNoEvents?: (props: Record<string, any>) => Child | Child[];
	renderAgendaEventDetails?: (props: Record<string, any>) => Child | Child[];
	renderResourceHeader?: (props: { resource: EventCalendarResource }) => Child | Child[];
	renderAgendaDayHeader?: (props: Record<string, any>) => Child | Child[];
	renderAgendaDaySummary?: (props: Record<string, any>) => Child | Child[];
}

export interface EventCalendarProps<TData = unknown> extends BaseProps, EventCalendarOptions<TData>, EventCalendarViewConfig<TData> {
	/** Adopt an instance from `createEventCalendar()` instead of creating one. */
	calendar?: EventCalendarInstance<TData>;
	/** Receives the imperative api: called with it, or ReUI's `{ current }` box. */
	apiRef?: ((api: EventCalendarApi<TData>) => void) | { current: EventCalendarApi<TData> | null };
}

export interface EventCalendarNavProps extends BaseProps {
	/** Default true. */
	showViewSwitcher?: boolean;
}

export interface EventCalendarNavButtonProps extends BaseProps {
	/** Tooltip content; `null` for none. */
	tooltip?: Child;
}

export interface EventCalendarTitleProps extends BaseProps {
	format?: (ctx: { title: string }) => Child;
}

export interface EventCalendarDatePickerProps extends EventCalendarNavButtonProps {
	/** "auto" picks a range for week / days / agenda. */
	mode?: "auto" | "single" | "range";
}

export interface EventCalendarContentProps extends BaseProps {
	components?: Partial<Record<CalendarView, EventCalendarViewComponent>>;
}

export const EventCalendar: QsComponent<EventCalendarProps<any>>;
export const EventCalendarContent: QsComponent<EventCalendarContentProps>;
export const EventCalendarToolbar: QsComponent<BaseProps>;
export const EventCalendarNav: QsComponent<EventCalendarNavProps>;
export const EventCalendarNavToday: QsComponent<EventCalendarNavButtonProps>;
export const EventCalendarNavPrev: QsComponent<EventCalendarNavButtonProps>;
export const EventCalendarNavNext: QsComponent<EventCalendarNavButtonProps>;
export const EventCalendarTitle: QsComponent<EventCalendarTitleProps>;
export const EventCalendarViewSwitcher: QsComponent<EventCalendarNavButtonProps>;
export const EventCalendarDatePicker: QsComponent<EventCalendarDatePickerProps>;

/** The calendar instance its parts read (found through the DOM, portals included). */
export const EventCalendarContext: Context<EventCalendarInstance<any> | null>;

/** Headless store: the same state and api without any DOM. */
export function createEventCalendar<TData = unknown>(options?: EventCalendarOptions<TData>): EventCalendarInstance<TData>;
/** The resolved view settings (weekends, week numbers, now line, off days). */
export function eventCalendarViewSettings(calendar: EventCalendarInstance<any>): Required<EventCalendarViewSettings>;

export const EventCalendarMonthView: EventCalendarViewComponent;
export const EventCalendarTimeGrid: EventCalendarViewComponent;
export const EventCalendarWeekView: EventCalendarViewComponent;
export const EventCalendarDayView: EventCalendarViewComponent;
export const EventCalendarDaysView: EventCalendarViewComponent;
export const EventCalendarResourceView: EventCalendarViewComponent;
export const EventCalendarAgendaView: EventCalendarViewComponent;
export const DEFAULT_VIEW_COMPONENTS: Record<CalendarView, EventCalendarViewComponent>;
export const DEFAULT_VIEW_CONFIG: EventCalendarViewConfig<any>;

export const BASE_VIEWS: CalendarView[];
export const ALL_VIEWS: CalendarView[];
export const EVENT_CALENDAR_COLORS: Array<{ name: string; value: string }>;
export const EVENT_CALENDAR_GHOST: { move: string; resize: string; invalid: string; invalidResize: string; invalidContent: string };
export const EVENT_CALENDAR_FADE_TRUNCATE: string;
export const EVENT_CALENDAR_SLOT_DRAFT: { box: string; segment: string; segmentStart: string; segmentEnd: string; surface: string; label: string };
/** Pointer activation policy: mouse distance, touch long-press, auto-scroll. */
export const EVENT_CALENDAR_ACTIVATION: {
	moveDistancePx: number;
	createDistancePx: number;
	touchDelayMs: number;
	touchTolerancePx: number;
	autoScrollEdgePx: number;
	autoScrollMaxStepPx: number;
};
/** Abort every drag/resize/create gesture in progress. */
export function cancelActiveEventCalendarGestures(): void;

export const DEFAULT_EVENT_CALENDAR_I18N: EventCalendarI18n;
export function mergeEventCalendarI18n(overrides?: EventCalendarI18nOverrides): EventCalendarI18n;
/** Parse an RRULE line ("RRULE:" optional); Z-less UNTIL is wall time in `timeZone`. */
export function parseRRuleString(input: string, timeZone?: string): EventCalendarRecurrenceRule;
export function formatRRuleString(rule: EventCalendarRecurrenceRule): string;
export function expandRecurrence<TData = unknown>(
	event: CalendarEvent<TData>,
	range: EventCalendarDateRange,
	ctx: { timeZone: string; getOccurrences?: EventCalendarOptions<TData>["getOccurrences"] }
): EventCalendarOccurrence<TData>[];
export interface EventCalendarIndex<TData = unknown> {
	occurrences: EventCalendarOccurrence<TData>[];
	byDay: Map<string, { allDay: EventCalendarSegment<TData>[]; timed: EventCalendarSegment<TData>[] }>;
	[key: string]: any;
}
export function buildEventIndex<TData = unknown>(
	events: CalendarEvent<TData>[],
	visibleRange: EventCalendarDateRange,
	opts: { timeZone: string; weekStartsOn: number; eventOrder?: EventCalendarOptions<TData>["eventOrder"]; getOccurrences?: EventCalendarOptions<TData>["getOccurrences"] }
): EventCalendarIndex<TData>;
export function getViewDateRange(
	view: CalendarView,
	date: Date,
	opts: { timeZone: string; weekStartsOn: number; dayCount?: number; agendaDayCount?: number; fixedWeeks?: boolean }
): { visible: EventCalendarDateRange; active: EventCalendarDateRange };
/** The error thrown for an RRULE part outside the supported subset. */
export function EventCalendarRecurrenceError(part: string): Error;
