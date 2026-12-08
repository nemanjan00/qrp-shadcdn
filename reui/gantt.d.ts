/**
 * Gantt — a resource tree beside a zoomable, infinitely scrolling timeline,
 * with draggable/resizable bars, summary rollups, baselines, dependency
 * arrows, off days and time zones (ReUI, MIT, Keenthemes).
 */

import type { BaseProps, Controllable, MaybeThunk, QsComponent } from "../index.js";
import type { Renderable } from "@nemanjan00/qrp";
import type { Locale } from "date-fns";

export type GanttBarId = string;
export type GanttScale = "day" | "week" | "month" | "quarter" | "year";
export type GanttScheduleMode = "single" | "multiple";
export type GanttOverlapPolicy = "allow" | "reject" | "clamp";
export type GanttRowAlign = "start" | "center";
export type GanttWeekday = "MO" | "TU" | "WE" | "TH" | "FR" | "SA" | "SU";
export type GanttBaselineVariance = "early" | "late" | "on-time";
export type GanttGridLine = boolean | "solid" | "dashed";

/** One tree node: a task (one schedule) or a resource lane (many). Children nest as collapsible groups. */
export interface GanttResource {
	id: string;
	title: string;
	color?: string;
	/** Per-node cardinality; falls back to the view-level default. */
	scheduleMode?: GanttScheduleMode;
	/** Planned window for the whole node, ghosted behind its lanes. Set both or neither. */
	baselineStart?: Date;
	baselineEnd?: Date;
	children?: GanttResource[];
}

export type GanttNode = GanttResource;

/** Half-open: `start` inclusive, `end` exclusive. */
export interface GanttDateRange {
	start: Date;
	end: Date;
}

export interface GanttRecurrenceRule {
	freq: "daily" | "weekly" | "monthly" | "yearly";
	interval?: number;
	count?: number;
	/** Inclusive, unlike the exclusive `end` of a range. */
	until?: Date;
	byWeekday?: Array<GanttWeekday | { day: GanttWeekday; ordinal: number }>;
	byMonthDay?: number[];
	byMonth?: number[];
	weekStart?: GanttWeekday;
	exDates?: Date[];
	rDates?: Date[];
}

export interface GanttEvent<TData = unknown> {
	id: GanttBarId;
	title: string;
	/** `end` is exclusive and must be >= start. */
	start: Date;
	end: Date;
	allDay?: boolean;
	/** Structured rule or a raw "RRULE:..." line. */
	recurrence?: GanttRecurrenceRule | string;
	recurringEventId?: GanttBarId;
	originalStart?: Date;
	/** Token or CSS color; flows to the --gantt-event-color var. */
	color?: string;
	readOnly?: boolean;
	draggable?: boolean;
	resizable?: boolean;
	priority?: number;
	/** Completion 0-100. */
	progress?: number;
	/** Planned window drawn behind the bar. Set both or neither. */
	baselineStart?: Date;
	baselineEnd?: Date;
	zIndex?: number;
	resourceId?: string;
	/** Finish-to-start predecessors, drawn as arrows. */
	dependencies?: GanttBarId[];
	data?: TData;
}

export interface GanttOccurrence<TData = unknown> {
	/** Stable per instance: `${event.id}::${startISO}`. */
	key: string;
	eventId: GanttBarId;
	event: GanttEvent<TData>;
	start: Date;
	end: Date;
	allDay: boolean;
	isRecurring: boolean;
	recurrenceIndex?: number;
}

export interface GanttSegment<TData = unknown> {
	occurrence: GanttOccurrence<TData>;
	day: Date;
	isStart: boolean;
	isEnd: boolean;
	continuesBefore: boolean;
	continuesAfter: boolean;
	startMin?: number;
	endMin?: number;
	column?: number;
	columnCount?: number;
	columnSpan?: number;
}

export interface GanttBaseline {
	start: Date;
	end: Date;
	milestone: boolean;
}

export interface GanttSelection {
	eventKeys: string[];
	slot: { start: Date; end: Date; allDay: boolean } | null;
}

export interface GanttInteractions {
	drag: boolean;
	resize: boolean;
	selectSlot: boolean;
}

export interface GanttDragState<TData = unknown> {
	kind: "move" | "resize-start" | "resize-end";
	occurrence: GanttOccurrence<TData>;
	proposedStart: Date;
	proposedEnd: Date;
	proposedAllDay: boolean;
	proposedResourceId?: string;
	valid: boolean;
}

export interface GanttSlotDraft {
	start: Date;
	end: Date;
	allDay: boolean;
	resourceId?: string;
}

export interface GanttState<TData = unknown> {
	scale: GanttScale;
	date: Date;
	visibleRange: GanttDateRange;
	activeRange: GanttDateRange;
	events: GanttEvent<TData>[];
	selection: GanttSelection;
	interactions: GanttInteractions;
	loading: boolean;
	drag: GanttDragState<TData> | null;
	slotDraft: GanttSlotDraft | null;
	viewportCenter: Date | null;
}

export interface GanttRangeInfo {
	range: GanttDateRange;
	activeRange: GanttDateRange;
	scale: GanttScale;
	date: Date;
	timeZone: string;
}

export interface GanttProposedUpdate<TData = unknown> {
	/** The event as it was before this change. */
	event: GanttEvent<TData>;
	/** null when source === "api". */
	occurrence: GanttOccurrence<TData> | null;
	start: Date;
	end: Date;
	allDay: boolean;
	resourceId?: string;
	source: "drag" | "resize-start" | "resize-end" | "keyboard" | "api";
}

/** false = reject, void/true = accept, object = accept with adjustment. */
export type GanttUpdateResult = boolean | void | { start?: Date; end?: Date; allDay?: boolean };

export interface GanttSlotInfo {
	date: Date;
	end?: Date;
	allDay: boolean;
	resourceId?: string;
}

export interface GanttResourceReorder {
	resourceId: string;
	parentId: string | null;
	index: number;
	resources: GanttResource[];
}

export interface GanttOffDaysConfig {
	/** Weekday numbers treated as off (0 = Sunday). Default [0, 6]. */
	weekendDays?: number[];
	dates?: Date[];
	isOffDay?: (day: Date) => boolean;
	/** Marker classes; default "bg-muted/40". */
	className?: string;
}

export interface GanttColumnContext {
	resource: GanttResource;
	depth: number;
	isGroup: boolean;
	collapsed: boolean;
}

/** One extra tree-panel column after the name column. */
export interface GanttColumn {
	id: string;
	title?: Renderable;
	/** Px. Default 96. */
	width?: number;
	align?: "start" | "center" | "end";
	render?: (ctx: GanttColumnContext) => Renderable;
	className?: string;
}

export interface GanttActivationConfig {
	moveDistancePx?: number;
	createDistancePx?: number;
	touchDelayMs?: number;
	touchTolerancePx?: number;
}

export interface GanttTimelineLines {
	vertical?: GanttGridLine;
	horizontal?: GanttGridLine;
}

export interface GanttResolvedLines {
	vertical: "solid" | "dashed" | null;
	horizontal: "solid" | "dashed" | null;
}

export interface GanttMetrics {
	laneHeight?: number;
	laneGap?: number;
	rowPadding?: number;
	minRowHeight?: number;
	ghostHeight?: number;
	autoLabelMin?: number;
	unitWidths?: Partial<Record<GanttScale, number>>;
	minTimelineWidth?: number;
	infiniteScrollEdge?: number;
}

export interface GanttTreePanelConfig {
	/** Px. Default 288. */
	width?: number;
	minWidth?: number;
	maxWidth?: number;
	resizable?: boolean;
	nameColumnWidth?: number;
	onWidthChange?: (width: number) => void;
}

export interface GanttClassNames {
	nav?: string;
	toolbar?: string;
	view?: string;
	event?: string;
	baseline?: string;
	dependencies?: string;
}

export interface GanttRenderEventProps<TData = unknown> {
	occurrence: GanttOccurrence<TData>;
	segment: GanttSegment<TData>;
	isDragging: boolean;
	isSelected: boolean;
}

export interface GanttDragIndicatorProps<TData = unknown> {
	occurrence: GanttOccurrence<TData>;
	kind: "move" | "resize-start" | "resize-end";
	start: Date;
	end: Date;
	valid: boolean;
	baseline: GanttBaseline | null;
}

export interface GanttI18nLabels {
	today: string;
	previous: string;
	next: string;
	addEvent: string;
	addTask: string;
	allDay: string;
	loading: string;
	event: string;
	events: (count: number) => string;
	week: (weekNumber: number) => string;
	resources: string;
	goToDate: string;
	scheduleHint: string;
	scheduleHintDrag: string;
	reorder: string;
	selectView: string;
	zoomIn: string;
	zoomOut: string;
	resizePanel: string;
	jumpToBar: (title: string) => string;
	progress: (percent: number) => string;
	durationDays: (days: number) => string;
	continues: string;
	planned: (rangeLabel: string) => string;
	milestone: string;
	scales: Record<GanttScale, string>;
	[key: string]: any;
}

export interface GanttI18nConfig {
	labels: GanttI18nLabels;
	formats: { monthTitle: string; dayTitle: string; timeGutter: string; eventTime: string };
	functions: Record<string, (...args: any[]) => string>;
}

export interface GanttI18nOverrides {
	labels?: Partial<Omit<GanttI18nLabels, "scales">> & { scales?: Partial<Record<GanttScale, string>> };
	formats?: Partial<GanttI18nConfig["formats"]>;
	functions?: Partial<GanttI18nConfig["functions"]>;
}

export interface GanttApi<TData = unknown> {
	next(): void;
	prev(): void;
	today(): void;
	goTo(date: Date): void;
	setScale(scale: GanttScale): void;
	getEvents(): GanttEvent<TData>[];
	getEvent(id: GanttBarId): GanttEvent<TData> | undefined;
	setEvents(events: GanttEvent<TData>[]): void;
	addEvent(event: GanttEvent<TData>): void;
	updateEvent(id: GanttBarId, patch: Partial<GanttEvent<TData>>): void;
	removeEvent(id: GanttBarId): void;
	getOccurrences(range?: GanttDateRange): GanttOccurrence<TData>[];
	findOverlapping(candidate: { start: Date; end: Date; excludeEventId?: string }): GanttOccurrence<TData>[];
	select(selection: Partial<GanttSelection>): void;
	selectEvent(key: string, opts?: { additive?: boolean }): void;
	clearSelection(): void;
	setInteractions(patch: Partial<GanttInteractions>): void;
	getVisibleRange(): GanttDateRange;
	getActiveRange(): GanttDateRange;
	/** TZDate in the gantt's display time zone. */
	toZoned(date: Date): Date;
}

/** Engine options: state pairs (value/thunk + `on*Change`, or `default*`) and callbacks. */
export interface GanttOptions<TData = unknown> {
	events?: Controllable<GanttEvent<TData>[]>;
	defaultEvents?: GanttEvent<TData>[];
	scale?: Controllable<GanttScale>;
	defaultScale?: GanttScale;
	date?: Controllable<Date>;
	defaultDate?: Date;
	selection?: Controllable<GanttSelection>;
	defaultSelection?: GanttSelection;
	interactions?: Controllable<Partial<GanttInteractions>>;
	defaultInteractions?: Partial<GanttInteractions>;
	loading?: MaybeThunk<boolean>;
	timeZone?: MaybeThunk<string>;
	locale?: MaybeThunk<Locale>;
	weekStartsOn?: MaybeThunk<0 | 1 | 2 | 3 | 4 | 5 | 6>;
	slotDuration?: MaybeThunk<number>;
	snapDuration?: MaybeThunk<number>;
	i18n?: MaybeThunk<GanttI18nOverrides>;
	rangeBounds?: MaybeThunk<{ min?: Date; max?: Date }>;
	activation?: MaybeThunk<GanttActivationConfig>;
	maxRangeWindow?: MaybeThunk<number>;
	resources?: MaybeThunk<GanttResource[]>;
	overlap?: MaybeThunk<GanttOverlapPolicy>;
	enforceCanDrop?: MaybeThunk<boolean>;
	getEventPriority?: (event: GanttEvent<TData>) => number;
	eventOrder?: (a: GanttOccurrence<TData>, b: GanttOccurrence<TData>) => number;
	getOccurrences?: (event: GanttEvent<TData>, range: GanttDateRange, ctx: { timeZone: string }) => Array<{ start: Date; end: Date }> | null;
	onEventClick?: (occurrence: GanttOccurrence<TData>, event: MouseEvent) => void;
	onEventDoubleClick?: (occurrence: GanttOccurrence<TData>, event: MouseEvent) => void;
	/** Commit gate for every timing change: false rejects, an object adjusts. */
	onEventUpdate?: (update: GanttProposedUpdate<TData>) => GanttUpdateResult;
	canDropEvent?: (update: GanttProposedUpdate<TData>) => boolean;
	onSlotClick?: (slot: GanttSlotInfo, event: MouseEvent) => void;
	onSelectSlot?: (slot: GanttSlotDraft) => void;
	canSelectSlot?: (slot: GanttSlotDraft) => boolean;
	onCreateTask?: (ctx: { parentId: string | null; index: number }) => void;
	canCreateTask?: (ctx: { parentId: string | null }) => boolean;
	onResourceClick?: (ctx: GanttColumnContext, event: MouseEvent) => void;
	onResourceDoubleClick?: (ctx: GanttColumnContext, event: MouseEvent) => void;
	onRangeChange?: (info: GanttRangeInfo) => void;
	onScaleChange?: (scale: GanttScale) => void;
	onDateChange?: (date: Date) => void;
	onSelectionChange?: (selection: GanttSelection) => void;
	onInteractionsChange?: (interactions: GanttInteractions) => void;
	onEventsChange?: (events: GanttEvent<TData>[]) => void;
	/** Apply the move by adopting `proposal.resources`; return false to reject. */
	onResourceReorder?: (proposal: GanttResourceReorder) => void | false;
	canReorderResource?: (proposal: GanttResourceReorder) => boolean;
	onResourceReorderReject?: (proposal: GanttResourceReorder) => void;
}

/** View-layer configuration (values or thunks; callbacks are plain functions). */
export interface GanttViewConfig<TData = unknown> {
	nowIndicator?: MaybeThunk<boolean>;
	/** Day-scale unit interval in minutes. Default 60. */
	interval?: MaybeThunk<number>;
	scrollbars?: MaybeThunk<"custom" | "native">;
	displayScheduleHint?: MaybeThunk<boolean>;
	initialCenter?: MaybeThunk<"now" | "anchor" | Date>;
	displayCreateTaskHint?: MaybeThunk<boolean>;
	dragCreate?: MaybeThunk<boolean>;
	zoomControl?: MaybeThunk<boolean>;
	wheelZoom?: MaybeThunk<boolean>;
	navButtonVariant?: MaybeThunk<"ghost" | "outline" | "secondary" | "default">;
	navButtonSize?: MaybeThunk<"sm" | "default">;
	offDays?: MaybeThunk<boolean | GanttOffDaysConfig>;
	columns?: MaybeThunk<GanttColumn[]>;
	columnsMenu?: Renderable;
	treePanel?: MaybeThunk<GanttTreePanelConfig>;
	metrics?: MaybeThunk<GanttMetrics>;
	timelineLines?: MaybeThunk<GanttTimelineLines | "vertical" | "both" | "none">;
	barLabel?: MaybeThunk<"inside" | "outside" | "auto">;
	offscreenIndicators?: MaybeThunk<boolean>;
	infiniteScroll?: MaybeThunk<boolean>;
	zoomRange?: MaybeThunk<{ min?: number; max?: number; step?: number }>;
	stickyNav?: MaybeThunk<boolean>;
	rowCheckboxes?: MaybeThunk<boolean>;
	selectedRows?: Controllable<string[]>;
	onSelectedRowsChange?: (ids: string[]) => void;
	collapsedGroups?: Controllable<string[]>;
	defaultCollapsedGroups?: string[];
	onCollapsedGroupsChange?: (ids: string[]) => void;
	zoom?: Controllable<number>;
	defaultZoom?: number;
	onZoomChange?: (zoom: number) => void;
	parentScheduling?: MaybeThunk<boolean>;
	summaryBars?: MaybeThunk<boolean>;
	baselineBars?: MaybeThunk<boolean>;
	dependencyLines?: MaybeThunk<boolean>;
	scheduleMode?: MaybeThunk<GanttScheduleMode>;
	rowAlign?: MaybeThunk<GanttRowAlign>;
	classNames?: MaybeThunk<GanttClassNames>;
	renderEvent?: (props: GanttRenderEventProps<TData>) => Renderable;
	/** ContextMenu items for a bar's right-click menu. */
	renderEventMenu?: (props: GanttRenderEventProps<TData>) => Renderable;
	renderResourceLabel?: (props: GanttColumnContext) => Renderable;
	renderResourceMenu?: (ctx: GanttColumnContext) => Renderable;
	renderNoResources?: () => Renderable;
	renderDragPreview?: (props: GanttDragIndicatorProps<TData>) => Renderable;
	renderResizeIndicator?: (props: GanttDragIndicatorProps<TData>) => Renderable;
	renderScheduleHint?: (props: { start: Date; end: Date; resource: GanttResource }) => Renderable;
	renderSummary?: (props: { resource: GanttResource; start: Date; end: Date; progress: number | null }) => Renderable;
	renderBaseline?: (props: { event: GanttEvent<TData>; start: Date; end: Date; milestone: boolean; variance: GanttBaselineVariance }) => Renderable;
	renderRowBaseline?: (props: { resource: GanttResource; start: Date; end: Date; milestone: boolean; variance: GanttBaselineVariance | null }) => Renderable;
	getSummaryProgress?: (ctx: { resource: GanttResource; events: GanttEvent<TData>[] }) => number | null;
}

/** A Gantt engine instance (createGanttState), shared by the parts through GanttContext. */
export interface GanttInstance<TData = unknown> {
	getState(): GanttState<TData>;
	settings(): Record<string, any>;
	api: GanttApi<TData>;
	internals: Record<string, any>;
	emitRangeIfChanged(): void;
}

export interface GanttProps<TData = unknown> extends GanttOptions<TData>, GanttViewConfig<TData>, BaseProps {
	/** Adopt an instance from createGanttState; option props are then ignored. */
	calendar?: GanttInstance<TData>;
	/** Called once with the imperative api (as Carousel's `setApi`). */
	setApi?: (api: GanttApi<TData>) => void;
	/** ReUI-compatible alias of `setApi`: a `{ current }` object or a function. */
	apiRef?: { current: GanttApi<TData> | null } | ((api: GanttApi<TData>) => void);
}

export interface GanttNavButtonProps extends BaseProps {
	/** Hint override; null disables the tooltip. */
	tooltip?: Renderable | null;
}

export interface GanttScaleSwitcherProps extends GanttNavButtonProps {
	/** Offered scales. Default all five. */
	scales?: GanttScale[];
}

export interface GanttBarProps<TData = unknown> extends BaseProps {
	segment: MaybeThunk<GanttSegment<TData>>;
	labelOutside?: MaybeThunk<boolean>;
	rowTitle?: MaybeThunk<string>;
}

export interface GanttViewProps extends BaseProps {
	/** Day-scale unit (minutes) override. */
	interval?: number;
}

export interface GanttNodeSchedules<TData = unknown> {
	node: GanttResource | null;
	scheduleMode: GanttScheduleMode;
	schedules: GanttOccurrence<TData>[];
	conflicts: Array<[GanttOccurrence<TData>, GanttOccurrence<TData>]>;
}

export const Gantt: QsComponent<GanttProps>;
export const GanttNav: QsComponent<{}>;
export const GanttNavToday: QsComponent<GanttNavButtonProps>;
export const GanttNavPrev: QsComponent<GanttNavButtonProps>;
export const GanttNavNext: QsComponent<GanttNavButtonProps>;
export const GanttTitle: QsComponent<{}>;
export const GanttScaleSwitcher: QsComponent<GanttScaleSwitcherProps>;
export const GanttDatePicker: QsComponent<{}>;
export const GanttToolbar: QsComponent<{}>;
export const GanttView: QsComponent<GanttViewProps>;
export const GanttBar: QsComponent<GanttBarProps>;

export const GANTT_SCALES: GanttScale[];
export const GANTT_COLORS: ReadonlyArray<{ name: string; value: string }>;
export const GANTT_ACTIVATION: Readonly<Required<GanttActivationConfig>>;

/** The qrp context carrying a gantt instance (provided by the Gantt root). */
export const GanttContext: any;

export function createGanttState<TData = unknown>(options?: GanttOptions<TData>): GanttInstance<TData>;
export function getGanttNodeSchedules<TData = unknown>(gantt: GanttInstance<TData> & { viewConfig: () => Record<string, any> }, nodeId: string): GanttNodeSchedules<TData>;
export function resolveScheduleMode(node: GanttResource | null | undefined, scheduleMode?: GanttScheduleMode): GanttScheduleMode;
export function resolveTimelineLines(value: GanttTimelineLines | "vertical" | "both" | "none" | undefined): GanttResolvedLines;
export function getGanttDateRange(scale: GanttScale, date: Date, opts: { timeZone: string; weekStartsOn: number }): { visibleRange: GanttDateRange; activeRange: GanttDateRange };
export function stepGanttDate(scale: GanttScale, date: Date, direction: 1 | -1 | number, opts: { timeZone: string }): Date;
export function buildDependencyPath(from: { x: number; y: number } | Array<{ x: number; y: number }>, to: { x: number; y: number }, opts: { clearance: number; laneStep: number; arrowSize: number; minStub?: number }): { line: string; arrow: string };
export function reorderResources(resources: GanttResource[], resourceId: string, parentId: string | null, index: number): GanttResource[] | null;
export function mergeGanttI18n(overrides?: GanttI18nOverrides): GanttI18nConfig;
/** Cancel (and revert) every in-flight gantt pointer gesture. */
export function cancelActiveGanttGestures(): void;

/**
 * ReUI's gantt-lib, gantt-recurrence and gantt-i18n helpers as one namespace
 * (`toZoned`, `zonedStartOfDay`, `resolveOffDay`, `expandRecurrence`…).
 */
export const ganttLib: {
	readonly toZoned: (date: Date, timeZone: string) => Date;
	readonly zonedStartOfDay: (date: Date, timeZone: string) => Date;
	readonly getDayKey: (date: Date, timeZone: string) => string;
	readonly resolveOffDay: (day: Date, timeZone: string, config: boolean | GanttOffDaysConfig | undefined) => boolean;
	readonly getBaselineVariance: (event: GanttEvent<any>) => GanttBaselineVariance | null;
	readonly resolveEventBaseline: (subject: { start: Date; end: Date; baselineStart?: Date; baselineEnd?: Date; recurrence?: unknown }) => GanttBaseline | null;
	readonly flattenResources: (resources: GanttResource[], depth?: number) => Array<{ resource: GanttResource; depth: number }>;
	readonly findResource: (resources: GanttResource[], id: string) => GanttResource | null;
	readonly parseRRuleString: (input: string, timeZone?: string) => GanttRecurrenceRule;
	readonly formatRRuleString: (rule: GanttRecurrenceRule) => string;
	readonly expandRecurrence: (event: GanttEvent<any>, range: GanttDateRange, ctx: { timeZone: string }) => GanttOccurrence<any>[];
	readonly DEFAULT_GANTT_I18N: GanttI18nConfig;
	readonly [name: string]: any;
};
