/**
 * reui/event-calendar.views.js — EventCalendar's views: the event chip, the
 * month grid (continuous bars, "+N more" popover), the week/day/N-days time
 * grid, the resource day view and the agenda list. Each view takes the
 * calendar instance and binds reactively to it.
 * Ported from ReUI (https://reui.io/docs/components/event-calendar, MIT, Keenthemes).
 */

import { el, state, list, when, effect, untracked, onDispose } from "@nemanjan00/qrp";
import { addDays, addMinutes, differenceInMinutes, format, getWeek } from "date-fns";
import { cn, uid } from "../utils/index.js";
import { Popover, PopoverTrigger, PopoverContent } from "../components/popover.js";
import { ScrollArea } from "../components/scroll-area.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import { PlusIcon, RepeatIcon, CalendarIcon } from "../icons/index.js";
import { IconStack } from "./icon-stack.js";
import { calendarGestures, markChipPress, wasRecentChipPress, wasRecentDrag } from "./event-calendar.dnd.js";
import {
	flattenResources,
	getDayKey,
	getDayTotalMinutes,
	getRangeKey,
	packTimedSegments,
	resolveOffDay,
	snapMinutes,
	spansMultipleDays,
	toZoned,
	zonedStartOfDay
} from "./event-calendar.lib.js";

/** Event color presets; each stays legible on light and dark surfaces. */
export const EVENT_CALENDAR_COLORS = [
	{ name: "Blue", value: "var(--color-blue-500)" },
	{ name: "Emerald", value: "var(--color-emerald-500)" },
	{ name: "Violet", value: "var(--color-violet-500)" },
	{ name: "Rose", value: "var(--color-rose-500)" },
	{ name: "Amber", value: "var(--color-amber-500)" },
	{ name: "Cyan", value: "var(--color-cyan-500)" },
	{ name: "Orange", value: "var(--color-orange-500)" },
	{ name: "Pink", value: "var(--color-pink-500)" },
	{ name: "Teal", value: "var(--color-teal-500)" },
	{ name: "Indigo", value: "var(--color-indigo-500)" }
];

/** Drag-ghost surfaces shared by every view. */
export const EVENT_CALENDAR_GHOST = {
	move: "rounded-sm border border-dashed border-(--ec-event-color)/50 bg-(--ec-event-color)/8",
	resize: "rounded-sm border border-dashed border-(--ec-event-color)/70 overflow-hidden",
	invalid: "border-destructive/70 bg-destructive/10",
	invalidResize: "border-destructive/70",
	invalidContent: "opacity-60"
};

/** Fade-out truncation for squeezed stacked timed blocks. */
export const EVENT_CALENDAR_FADE_TRUNCATE = "w-full truncate @max-[10rem]:text-clip @max-[10rem]:[mask-image:linear-gradient(to_right,#000_calc(100%-0.75rem),transparent)] @max-[10rem]:rtl:[mask-image:linear-gradient(to_left,#000_calc(100%-0.75rem),transparent)]";

/** The drag-to-create selection surfaces. */
export const EVENT_CALENDAR_SLOT_DRAFT = {
	box: "rounded-sm border border-dashed border-primary/40 bg-primary/5",
	segment: "border-y border-dashed border-primary/40",
	segmentStart: "rounded-s-sm border-s",
	segmentEnd: "rounded-e-sm border-e",
	surface: "bg-primary/5",
	label: "text-primary truncate px-1 py-0.5 text-[0.6875rem] leading-none font-medium"
};

/** Inline size of the timed-block track (leaves a create gutter at the end). */
export const EVENT_TRACK_WIDTH = "(100% - var(--ec-event-gutter, 0.75rem))";

const DAY_MS = 86400000;
const EMPTY = [];
const EMPTY_BUCKET = { allDay: [], timed: [] };
const SLOT_LINES = (interval) => `repeating-linear-gradient(to bottom, transparent, transparent calc(var(--ec-hour-height) * ${interval / 60} - var(--ec-slot-line-width, 1px)), var(--ec-slot-line-color, var(--color-border)) calc(var(--ec-hour-height) * ${interval / 60} - var(--ec-slot-line-width, 1px)), var(--ec-slot-line-color, var(--color-border)) calc(var(--ec-hour-height) * ${interval / 60}))`;

/* -------------------------------------------------------------------- helpers */

const boxes = new WeakMap();

/** A frozen, identity-stable list item for an object (list() rebuilds a row when it changes). */
const box = (value) => {
	if(!boxes.has(value)) {
		boxes.set(value, Object.freeze({ value }));
	}

	return boxes.get(value);
};

/** Recompute only when one of `deps()` changes (by identity). */
const memoBy = (deps, compute) => {
	let last = null;

	return () => {
		const next = deps();

		if(!last || next.length !== last.deps.length || next.some((dep, i) => dep !== last.deps[i])) {
			last = { deps: next, value: compute(next) };
		}

		return last.value;
	};
};

const flag = (value) => (value ? "true" : null);

const children = (node) => (node instanceof DocumentFragment ? [...node.childNodes] : node);

const tzOf = (cal) => cal.settings().timeZone;

const fmt = (cal, date, pattern) => format(toZoned(date, tzOf(cal)), pattern, { locale: cal.settings().locale });

const classNames = (cal) => cal.viewConfig().classNames || {};

/**
 * Keep a hover Tooltip from opening on the focus a click gives its trigger:
 * Radix opens a tooltip on keyboard focus only, and then at once (no delay).
 * Registered before the Tooltip wraps the node, so this listener runs first
 * and can stop its own. `onKeyboardFocus`, when given, replaces the
 * Tooltip's own focus handling (it opens the tooltip without the delay).
 * TODO(qrp-shadcdn): utils/popup.js hoverIntent should ignore pointer-driven
 * focus and open on keyboard focus without the hover delay.
 *
 * @param {HTMLElement} node the trigger
 * @param {Function} [onKeyboardFocus] called on a focus no pointer press gave
 * @returns {HTMLElement} node
 */
export const tooltipFocusFromKeyboard = (node, onKeyboardFocus) => {
	let pointer = false;

	node.addEventListener("pointerdown", () => {
		pointer = true;
	});
	node.addEventListener("focus", (e) => {
		// With a callback the keyboard focus is fully handled here: the
		// Tooltip's own (delayed) open would reopen it after an Escape.
		if(pointer || onKeyboardFocus) {
			e.stopImmediatePropagation();
		}

		if(!pointer && onKeyboardFocus) {
			onKeyboardFocus();
		}

		pointer = false;
	});
	node.addEventListener("blur", () => {
		pointer = false;
	});
	// A press that gave no focus (Safari doesn't focus buttons on click) must
	// not swallow the next keyboard focus: focus lands between down and up.
	node.addEventListener("pointerup", () => {
		pointer = false;
	});
	node.addEventListener("pointercancel", () => {
		pointer = false;
	});

	return node;
};

/** The view settings toggles resolved against the root view config. */
export const effectiveViewSettings = (cal) => {
	const vs = cal.sel.viewSettings();
	const vc = cal.viewConfig();

	return {
		weekends: vs.weekends !== undefined ? vs.weekends : true,
		weekNumbers: vs.weekNumbers !== undefined ? vs.weekNumbers : vc.showWeekNumbers,
		nowIndicator: vs.nowIndicator !== undefined ? vs.nowIndicator : vc.nowIndicator,
		offDays: vs.offDays !== undefined ? vs.offDays : (vc.offDays !== undefined && vc.offDays !== false)
	};
};

const offDayState = (cal, day) => {
	const vc = cal.viewConfig();
	const config = effectiveViewSettings(cal).offDays ? (typeof vc.offDays === "object" ? vc.offDays : true) : false;
	const isOff = resolveOffDay(day, tzOf(cal), config, cal.settings().weekendDays);
	const className = (typeof vc.offDays === "object" && vc.offDays.className) || "bg-muted/25";

	return { isOff, className };
};

const bucketOf = (cal, day) => cal.internals.getIndex().byDay.get(getDayKey(day, tzOf(cal))) || EMPTY_BUCKET;

const daysOf = (range, timeZone) => {
	const days = [];
	let cursor = zonedStartOfDay(range.start, timeZone);

	while(cursor < range.end) {
		days.push(cursor);
		cursor = zonedStartOfDay(addDays(toZoned(cursor, timeZone), 1), timeZone);
	}

	return days;
};

const isTodayDay = (cal, day) => getDayKey(day, tzOf(cal)) === getDayKey(new Date(), tzOf(cal));

/** Minute-positioned overlay block (ghosts, drafts, chips). */
export const minuteBlockStyle = (startMin, endMin, boundsStartMin) => ({
	top: `calc(var(--ec-hour-height) * ${(startMin - boundsStartMin) / 60})`,
	height: `calc(var(--ec-hour-height) * ${Math.max((endMin - startMin) / 60, 0.25)})`
});

const gesturesFor = (cal) => {
	if(!cal.gestures) {
		cal.gestures = calendarGestures(cal, () => {
			const names = classNames(cal);

			return { dragCarry: names.dragCarry, dragCarryInvalid: names.dragCarryInvalid, dropHint: names.dropHint };
		});
	}

	return cal.gestures;
};

const inTimeGridView = (view) => view === "week" || view === "day" || view === "days" || view === "resource";

/* ----------------------------------------------------------------------- chip */

/**
 * The one interactive event element in every view.
 *
 * @param {object} cal calendar instance
 * @param {object} segment the segment it renders
 * @param {string} view rendering view
 * @param {object} [opts]
 * @param {string|Function} [opts.class] extra classes
 * @param {boolean} [opts.preview] static, inert drag clone
 * @param {Function} [opts.onfocus]
 * @param {Function} [opts.onblur]
 * @returns {HTMLElement|Node[]}
 */
export const eventChip = (cal, segment, view, opts = {}) => {
	const vc = cal.viewConfig();
	const settings = cal.settings();
	const occurrence = segment.occurrence;
	const event = occurrence.event;
	const preview = Boolean(opts.preview);
	const isBar = occurrence.allDay || spansMultipleDays(occurrence, settings.timeZone);
	const inTimeGrid = inTimeGridView(view);
	const interactive = view !== "agenda" && !preview;
	const timedBlock = inTimeGrid && !isBar;
	const horizontalBar = isBar && !inTimeGrid;
	const stackedBlock = timedBlock && (segment.endMin || 0) - (segment.startMin || 0) >= vc.compactEventMinutes;
	const gestures = gesturesFor(cal);
	const isSelected = () => !preview && cal.sel.selection().eventKeys.includes(occurrence.key);
	const isDragging = () => {
		const drag = cal.sel.drag();

		return !preview && Boolean(drag) && drag.occurrence.key === occurrence.key;
	};
	const i18n = () => cal.settings().i18n;
	const timeLabel = () => i18n().functions.formatEventTime(toZoned(occurrence.start, tzOf(cal)), toZoned(occurrence.end, tzOf(cal)), occurrence.allDay, { locale: cal.settings().locale });
	const label = () => (i18n().functions.formatEventLabel ? i18n().functions.formatEventLabel(event.title, timeLabel()) : `${event.title}, ${timeLabel()}`);
	const continues = segment.continuesBefore || segment.continuesAfter;
	const ariaLabel = () => (i18n().functions.formatEventAriaLabel
		? i18n().functions.formatEventAriaLabel(event.title, timeLabel(), continues)
		: `${event.title}, ${timeLabel()}${continues ? `, ${i18n().labels.continues}` : ""}`);

	const defaultContent = () => [
		timedBlock ? null : el("span", {
			"aria-hidden": "true",
			"data-slot": "event-calendar-event-dot",
			class: "-me-0.5 size-1.5 shrink-0 rounded-full bg-(--ec-event-color)"
		}),
		occurrence.isRecurring ? RepeatIcon({ class: "size-2.5 shrink-0 opacity-70" }) : null,
		el("span", { class: cn("font-medium", stackedBlock ? EVENT_CALENDAR_FADE_TRUNCATE : "truncate") }, event.title),
		!occurrence.allDay && segment.isStart
			? (view === "month"
				? el("span", { class: "text-muted-foreground shrink-0" }, () => fmt(cal, occurrence.start, i18n().formats.eventTime))
				: el("span", { class: cn("text-muted-foreground hidden @[8rem]:inline", stackedBlock ? EVENT_CALENDAR_FADE_TRUNCATE : "truncate") }, timeLabel))
			: null
	];

	const agendaTimeText = () => {
		if(occurrence.allDay) {
			return i18n().labels.allDay;
		}

		const dayStart = zonedStartOfDay(segment.day, tzOf(cal));
		const dayEnd = addDays(toZoned(dayStart, tzOf(cal)), 1);
		const startsBefore = occurrence.start < dayStart;
		const endsAfter = occurrence.end > dayEnd;

		if(startsBefore && endsAfter) {
			return i18n().labels.allDay;
		}

		if(endsAfter) {
			return i18n().labels.timeFrom(fmt(cal, occurrence.start, i18n().formats.eventTime));
		}

		if(startsBefore) {
			return i18n().labels.timeUntil(fmt(cal, occurrence.end, i18n().formats.eventTime));
		}

		return i18n().functions.formatEventTime(toZoned(occurrence.start, tzOf(cal)), toZoned(occurrence.end, tzOf(cal)), false, { locale: cal.settings().locale });
	};

	const agendaContent = () => [
		el("span", { class: "text-muted-foreground w-40 shrink-0 truncate tabular-nums" }, agendaTimeText),
		el("span", { "aria-hidden": "true", "data-slot": "event-calendar-agenda-dot", class: "size-2 shrink-0 rounded-full bg-(--ec-event-color)" }),
		el("span", { class: "truncate text-sm" }, event.title),
		occurrence.isRecurring ? RepeatIcon({ class: "text-muted-foreground size-2.5 shrink-0" }) : null
	];

	const renderProps = { occurrence, segment, view, isDragging: untracked(isDragging), isSelected: untracked(isSelected) };
	const render = view === "agenda" ? vc.renderAgendaEvent : vc.renderEvent;
	const custom = render ? render(renderProps) : undefined;
	const content = custom !== undefined && custom !== null ? custom : (view === "agenda" ? agendaContent() : defaultContent());

	const tooltipOpts = typeof vc.eventTooltip === "object" ? vc.eventTooltip : null;
	const tooltipContent = !preview && vc.eventTooltip
		? (vc.renderEventTooltip ? vc.renderEventTooltip({ occurrence, segment, view, label: untracked(label) }) : null) || label
		: null;
	const tooltipOn = Boolean(tooltipContent);

	const grip = () => el("span", {
		"aria-hidden": "true",
		"data-slot": "event-calendar-resize-grip",
		class: cn("bg-foreground/40 rounded-full", timedBlock ? "h-0.5 w-2.5" : "h-2.5 w-0.5", classNames(cal).resizeGrip)
	});
	const handle = (edge, classes) => el("span", {
		"data-slot": "event-calendar-resize-handle",
		"data-edge": edge,
		class: cn(classes, classNames(cal).resizeHandle),
		onpointerdown: (e) => gestures.beginResize(e, segment, edge)
	}, grip());
	const handles = () => {
		const verticalBase = "absolute inset-x-1 flex h-1.5 cursor-ns-resize items-center justify-center opacity-0 transition-opacity duration-150 group-hover/ec-event:opacity-100";
		const horizontalBase = "absolute inset-y-0 flex w-2 cursor-ew-resize items-center justify-center opacity-0 transition-opacity duration-150 group-hover/ec-event:opacity-100";
		const horizontal = horizontalBar || (isBar && inTimeGrid);

		return [
			timedBlock && segment.isStart ? handle("start", `${verticalBase} top-0`) : null,
			timedBlock && segment.isEnd ? handle("end", `${verticalBase} bottom-0`) : null,
			horizontal && segment.isStart ? handle("start", `${horizontalBase} start-0`) : null,
			horizontal && segment.isEnd ? handle("end", `${horizontalBase} end-0`) : null
		];
	};
	const showResize = () => interactive && cal.sel.interactions().resize && !event.readOnly && event.resizable !== false;

	const node = el("button", {
		type: "button",
		// Base UI's tooltip trigger carries an id; mirror it so the reference matches.
		id: tooltipOn ? uid("ec-event") : null,
		"data-slot": "event-calendar-event",
		"data-view": view,
		"data-all-day": flag(occurrence.allDay),
		"data-recurring": flag(occurrence.isRecurring),
		"data-selected": () => flag(isSelected()),
		"data-dragging": () => flag(isDragging()),
		"data-preview": flag(preview),
		"data-past": flag(occurrence.end.getTime() < Date.now()),
		title: preview || tooltipOn ? null : label,
		"aria-label": ariaLabel,
		"aria-pressed": interactive ? () => String(isSelected()) : null,
		"aria-hidden": preview ? "true" : null,
		tabindex: preview ? "-1" : null,
		style: { "--ec-event-color": event.color || "var(--color-primary)" },
		onpointerdown: (e) => {
			e.stopPropagation();
			markChipPress();

			if(interactive) {
				gestures.beginMove(e, segment);
			}
		},
		onclick: (e) => {
			e.stopPropagation();

			if(wasRecentDrag()) {
				return;
			}

			const settingsNow = cal.settings();

			if(settingsNow.onEventClick) {
				settingsNow.onEventClick(occurrence, e);
			}

			if(e.defaultPrevented || view === "agenda") {
				return;
			}

			cal.api.selectEvent(occurrence.key);
		},
		ondblclick: (e) => {
			e.stopPropagation();

			const settingsNow = cal.settings();

			if(settingsNow.onEventDoubleClick) {
				settingsNow.onEventDoubleClick(occurrence, e);
			}
		},
		onfocus: opts.onfocus,
		onblur: opts.onblur,
		class: cn(
			"group/ec-event text-foreground relative flex w-full min-w-0 cursor-pointer touch-none items-center overflow-hidden text-start select-none",
			"focus-visible:ring-ring/50 outline-none focus-visible:ring-2",
			preview && "pointer-events-none",
			view === "agenda"
				? "gap-3 rounded-md text-sm"
				: cn(
					"@container gap-1.5 rounded-sm px-1.5 py-1 leading-normal",
					"bg-(--ec-event-color)/15 hover:bg-(--ec-event-color)/25",
					"dark:bg-(--ec-event-color)/20 dark:hover:bg-(--ec-event-color)/30",
					"inset-ring inset-ring-(--ec-event-color)/15",
					"transition-[background-color,box-shadow] duration-150",
					"data-dragging:opacity-40",
					"data-selected:bg-(--ec-event-color)/30 data-selected:inset-ring-(--ec-event-color)/40",
					segment.continuesBefore && "rounded-s-none",
					segment.continuesAfter && "rounded-e-none"
				),
			classNames(cal).event,
			opts.class
		)
	}, content, when(showResize, handles));

	if(!tooltipOn) {
		return node;
	}

	const tip = state({ open: false });
	const tipContent = TooltipContent({ side: (tooltipOpts && tooltipOpts.side) || "top", class: classNames(cal).eventTooltip }, tooltipContent);
	/* Radix opens a focused trigger's tooltip at once, as "instant-open".
	   Deferred a microtask: a chip focused as its popover (+N more) opens must
	   stack above that popover, so Escape closes the tooltip first.
	   TODO(qrp-shadcdn): utils/layer.js moves focus before it registers the
	   layer as dismissable, and Tooltip always says "delayed-open". */
	const openAtOnce = () => queueMicrotask(() => {
		if(node.ownerDocument.activeElement === node && !tip.open) {
			tip.open = true;
			[node, tipContent].forEach((part) => part.setAttribute("data-state", "instant-open"));
		}
	});

	return children(Tooltip({ open: [tip, "open"], delayDuration: tooltipOpts && tooltipOpts.delay !== undefined ? tooltipOpts.delay : 600 },
		TooltipTrigger(tooltipFocusFromKeyboard(node, openAtOnce)),
		tipContent));
};

/* ----------------------------------------------------------------- drag ghost */

/** Day-granular ghost for the month rows and the all-day lane. */
const barGhost = (cal, view, ghost, gridColumn, gridRow, barHeight, day) => el("div", {
	"aria-hidden": "true",
	class: cn("min-w-0 px-1", classNames(cal).monthBar),
	style: { gridColumn, gridRow: String(gridRow) }
}, el("div", {
	"data-slot": "event-calendar-drag-ghost",
	"data-kind": ghost.kind,
	"data-drop-invalid": flag(!ghost.valid),
	class: cn(
		`h-[calc(var(--ec-month-bar-h,${barHeight})-0.125rem)]`,
		ghost.kind === "move"
			? cn(EVENT_CALENDAR_GHOST.move, !ghost.valid && EVENT_CALENDAR_GHOST.invalid)
			: cn(EVENT_CALENDAR_GHOST.resize, !ghost.valid && EVENT_CALENDAR_GHOST.invalidResize),
		classNames(cal).dragGhost
	),
	style: { "--ec-event-color": ghost.color || "var(--color-primary)" }
}, ghost.kind === "move" ? null : eventChip(cal, {
	occurrence: Object.assign({}, ghost.occurrence, { start: ghost.proposedStart, end: ghost.proposedEnd }),
	day,
	isStart: ghost.isStart,
	isEnd: ghost.isEnd,
	continuesBefore: !ghost.isStart,
	continuesAfter: !ghost.isEnd
}, view, { preview: true, class: cn("h-full inset-ring-0", !ghost.valid && EVENT_CALENDAR_GHOST.invalidContent) })));

const ghostKey = (ghost) => (ghost
	? [ghost.kind, ghost.valid, ghost.colStart, ghost.colSpan, ghost.lane, ghost.proposedStart.getTime(), ghost.proposedEnd.getTime()].join("|")
	: null);

/* ----------------------------------------------------------------- month view */

let focusedChip = null;

const restoreChipFocus = (root, segments) => {
	const pending = focusedChip;

	if(!root || !pending || pending.node.isConnected) {
		return;
	}

	const active = document.activeElement;

	if(active && active !== document.body) {
		return;
	}

	const index = segments.findIndex((segment) => segment.occurrence.eventId === pending.eventId &&
		segment.occurrence.recurrenceIndex === pending.recurrenceIndex);
	const chip = index < 0 ? null : root.querySelectorAll("[data-slot=event-calendar-event]")[index];

	if(chip) {
		focusedChip = null;
		chip.focus();
	}
};

/** "+N more" trigger + popover listing a day's hidden events. */
const moreIndicator = (cal, day, overflow) => {
	const ui = state({ open: false });
	const headerId = uid("ec-more");
	const segments = () => overflow().segments;
	const dropInto = () => overflow().dropInto;

	effect(() => {
		if(cal.sel.drag() !== null) {
			untracked(() => {
				ui.open = false;
			});
		}
	});

	const trigger = el("button", {
		type: "button",
		id: uid("ec-more-trigger"),
		"data-slot": "event-calendar-more",
		"data-drop-into": () => (dropInto() ? "" : null),
		"data-drop-invalid": () => (dropInto() && !dropInto().valid ? "" : null),
		class: () => cn(
			"text-muted-foreground hover:text-foreground cursor-pointer truncate rounded-sm px-1.5 text-start",
			dropInto() && cn(
				"flex shrink-0 items-center border border-dashed",
				dropInto().valid
					? "text-foreground border-(--ec-event-color)/50 bg-(--ec-event-color)/8"
					: "border-destructive/70 bg-destructive/10 text-destructive"
			),
			classNames(cal).moreIndicator
		),
		style: () => (dropInto()
			? { "--ec-event-color": dropInto().color || "var(--color-primary)", height: "calc(var(--ec-month-bar-h, 1.75rem) - 0.125rem)" }
			: { "--ec-event-color": "", height: "" }),
		onclick: (e) => {
			e.stopPropagation();

			const settings = cal.settings();
			const verdict = settings.onMoreClick ? settings.onMoreClick(day, segments().map((segment) => segment.occurrence), e) : undefined;

			if(verdict === false) {
				e.preventDefault();
				e.stopImmediatePropagation();
				ui.open = false;
			}
		}
	}, () => {
		const vc = cal.viewConfig();
		const count = overflow().count;
		const custom = vc.renderMoreIndicator ? vc.renderMoreIndicator({ day, count, segments: segments() }) : null;

		return custom === null || custom === undefined ? cal.settings().i18n.labels.more(count) : custom;
	});

	const vc = cal.viewConfig();
	const chipList = () => el("div", { class: "flex flex-col gap-1 py-1 ps-1 pe-4" },
		list(() => segments().map(box), (item) => item.value.occurrence.key, (item) => eventChip(cal, item.value, "month", { class: "py-0.5" })));
	const body = vc.renderMoreContent
		? vc.renderMoreContent({ day, segments: untracked(segments), close: () => {
			ui.open = false;
		} })
		: [
			el("div", {
				id: headerId,
				class: cn("text-muted-foreground px-1 py-1 text-xs font-medium", classNames(cal).morePopoverHeader)
			}, () => fmt(cal, day, cal.settings().i18n.formats.moreDayHeader)),
			vc.scrollbars === "native"
				? el("div", { "data-ec-native-scroll": "", class: "-me-2 max-h-(--ec-more-max-height,16rem) min-h-0 overflow-y-auto" }, chipList())
				: ScrollArea({ class: "-me-2 min-h-0 **:data-[slot=scroll-area-viewport]:max-h-(--ec-more-max-height,16rem)" }, chipList())
		];
	const content = PopoverContent({
		align: vc.morePopoverAlign,
		"aria-labelledby": vc.renderMoreContent ? null : headerId,
		"aria-label": vc.renderMoreContent ? untracked(() => fmt(cal, day, cal.settings().i18n.formats.moreDayHeader)) : null,
		class: cn("w-64 gap-1! p-2! text-xs", classNames(cal).morePopover),
		onclick: (e) => e.stopPropagation()
	}, body);
	const root = Popover({ open: [ui, "open"] }, PopoverTrigger(trigger), content);

	content.setAttribute("data-slot", "event-calendar-more-popover");
	// Base UI's popup is focusable but not tabbable and its ScrollArea
	// viewport is not a tab stop here, so opening focuses the first chip.
	content.setAttribute("tabindex", "-1");
	content.querySelectorAll("[data-slot=scroll-area-viewport]").forEach((viewport) => viewport.setAttribute("tabindex", "-1"));

	return children(root);
};

const monthCell = (cal, ctx, row, day, col) => {
	const settings = cal.settings();
	const timeZone = settings.timeZone;
	const gestures = gesturesFor(cal);
	const dayStart = zonedStartOfDay(day, timeZone);
	const dayEnd = addDays(toZoned(dayStart, timeZone), 1);
	const isToday = isTodayDay(cal, day);
	const isOutside = () => {
		const active = cal.sel.activeRange();

		return dayStart < active.start || dayStart >= active.end;
	};
	const off = () => offDayState(cal, day);
	const dropTarget = () => {
		const drag = cal.sel.drag();

		if(!drag || !(drag.proposedStart < dayEnd && drag.proposedEnd > dayStart)) {
			return null;
		}

		return drag.valid ? "valid" : "invalid";
	};
	const isInteracting = () => cal.viewConfig().showDayAddButton && (cal.sel.drag() !== null || cal.sel.slotDraft() !== null);
	const inDraft = () => {
		const draft = cal.sel.slotDraft();

		if(!draft || !draft.allDay || draft.start >= dayEnd || draft.end <= dayStart) {
			return null;
		}

		return { isStart: draft.start >= dayStart, isEnd: draft.end <= dayEnd };
	};
	const inlineDrop = () => {
		const drag = cal.sel.drag();

		if(!drag || drag.kind !== "move" || drag.proposedAllDay || drag.proposedEnd.getTime() - drag.proposedStart.getTime() > DAY_MS) {
			return null;
		}

		const dropDayMs = zonedStartOfDay(drag.proposedStart, timeZone).getTime();

		if(dropDayMs !== dayStart.getTime() || zonedStartOfDay(drag.occurrence.start, timeZone).getTime() === dayStart.getTime()) {
			return null;
		}

		return { min: (drag.proposedStart.getTime() - dropDayMs) / 60000, valid: drag.valid, color: drag.occurrence.event.color };
	};

	const split = () => {
		const info = ctx.rowInfo();
		const cap = ctx.cap();
		const autoFit = ctx.autoFit();
		const segments = bucketOf(cal, day);
		const hiddenBarKeys = info.hiddenBarKeysByCol[col];
		const reservedLanes = info.reservedByCol[col];
		const extraHidden = hiddenBarKeys.size;
		const hiddenBarSegs = segments.allDay.filter((s) => hiddenBarKeys.has(s.occurrence.key));
		const m = segments.timed.length;
		const timedSlots = Math.max(0, cap - reservedLanes);
		const staticOverflow = extraHidden > 0 || m > timedSlots;
		const staticShown = autoFit && staticOverflow ? Math.max(0, timedSlots - 1) : timedSlots;
		const overflowSegments = hiddenBarSegs.concat(segments.timed.slice(staticShown));
		const drop = inlineDrop();

		if(!drop) {
			return { reservedLanes, visibleTimed: segments.timed.slice(0, staticShown), count: overflowSegments.length, placeholderIndex: -1, placeholderAtMore: false, segments: overflowSegments, drop };
		}

		const insertRank = segments.timed.filter((s) => (s.startMin || 0) <= drop.min).length;
		const dropOverflow = extraHidden > 0 || m + 1 > timedSlots;
		const vis = !dropOverflow ? m + 1 : (autoFit ? Math.max(0, timedSlots - 1) : timedSlots);
		const placeholderAtMore = insertRank >= vis;
		const visibleTimed = placeholderAtMore ? segments.timed.slice(0, vis) : segments.timed.slice(0, Math.max(0, vis - 1));

		return {
			reservedLanes,
			visibleTimed,
			count: extraHidden + (m - visibleTimed.length) + (placeholderAtMore ? 1 : 0),
			placeholderIndex: placeholderAtMore ? -1 : insertRank,
			placeholderAtMore,
			segments: overflowSegments,
			drop
		};
	};

	const placeholderItem = Object.freeze({ value: { placeholder: true } });
	const items = () => {
		const current = split();
		const chips = current.visibleTimed.map(box);

		if(current.placeholderIndex < 0) {
			return chips;
		}

		return chips.slice(0, current.placeholderIndex).concat([placeholderItem], chips.slice(current.placeholderIndex));
	};

	const placeholder = () => el("div", {
		"aria-hidden": "true",
		"data-slot": "event-calendar-drop-placeholder",
		"data-drop-invalid": () => (inlineDrop() && !inlineDrop().valid ? "true" : null),
		class: () => cn(
			"shrink-0 rounded-sm border border-dashed",
			!inlineDrop() || inlineDrop().valid ? "border-(--ec-event-color)/50 bg-(--ec-event-color)/8" : "border-destructive/70 bg-destructive/10",
			classNames(cal).dragGhost
		),
		style: () => ({
			"--ec-event-color": (inlineDrop() && inlineDrop().color) || "var(--color-primary)",
			height: "calc(var(--ec-month-bar-h, 1.75rem) - 0.125rem)"
		})
	});

	const contentNode = el("div", {
		class: cn("flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden px-1 pt-1.5", classNames(cal).monthCellContent)
	},
	when(() => split().reservedLanes, (lanes) => el("div", {
		"aria-hidden": "true",
		class: "shrink-0",
		style: { height: `calc(${lanes} * var(--ec-month-bar-h, 1.75rem) - 0.125rem)` }
	})),
	list(items, (item) => (item.value.placeholder ? "ec-drop-placeholder" : item.value.occurrence.key), (item) => {
		if(item.value.placeholder) {
			return placeholder();
		}

		const segment = item.value;

		return eventChip(cal, segment, "month", {
			class: "shrink-0",
			onfocus: (e) => {
				focusedChip = { node: e.currentTarget, eventId: segment.occurrence.eventId, recurrenceIndex: segment.occurrence.recurrenceIndex };
			},
			// Removing a focused node fires blur while it is still connected
			// (React swallows that one during its commit), so the check waits a
			// microtask: only a chip still in the tree lost focus on its own.
			onblur: (e) => {
				const node = e.currentTarget;

				queueMicrotask(() => {
					if(node.isConnected && focusedChip && focusedChip.node === node) {
						focusedChip = null;
					}
				});
			}
		});
	}),
	when(() => split().count > 0, () => moreIndicator(cal, day, () => {
		const current = split();

		return {
			count: current.count,
			segments: current.segments,
			dropInto: current.placeholderAtMore && current.drop ? { color: current.drop.color, valid: current.drop.valid } : undefined
		};
	})));

	if(ctx.registerProbe && col === 0 && row.first) {
		ctx.registerProbe(contentNode);
	}

	effect(() => {
		const visible = split().visibleTimed;

		queueMicrotask(() => restoreChipFocus(contentNode, visible));
	});

	const footer = el("div", { class: cn("flex items-center justify-end gap-1 px-2 pb-1.5", classNames(cal).monthCellFooter) },
		when(() => cal.viewConfig().showDayAddButton && !isInteracting(), () => el("button", {
			type: "button",
			"data-slot": "event-calendar-day-add",
			"aria-label": () => cal.settings().i18n.labels.addEvent,
			class: cn("bg-primary text-primary-foreground flex size-5 cursor-pointer items-center justify-center rounded-sm opacity-0 transition-opacity group-hover/ec-cell:opacity-100 focus-visible:opacity-100", classNames(cal).dayAddButton),
			onclick: (e) => {
				e.stopPropagation();

				const s = cal.settings();

				if(s.onSlotClick) {
					s.onSlotClick({ date: day, allDay: true, view: "month" }, e);
				}
			}
		}, PlusIcon({ class: "size-3.5" }))),
		el("span", {
			"data-slot": "event-calendar-month-day-number",
			class: () => cn(
				"flex size-5 items-center justify-center rounded-full",
				isOutside() && "text-muted-foreground",
				isToday && "bg-primary text-primary-foreground font-light",
				classNames(cal).monthDayNumber
			)
		}, () => fmt(cal, day, cal.settings().i18n.formats.monthCellDay)));

	const vc = cal.viewConfig();
	const custom = vc.renderMonthCell
		? vc.renderMonthCell({ day, segments: untracked(() => bucketOf(cal, day)), isToday, isOutside: untracked(isOutside), overflowCount: untracked(() => split().count), defaultContent: [contentNode, footer] })
		: null;

	return el("div", {
		role: "gridcell",
		"data-slot": "event-calendar-month-cell",
		"data-today": flag(isToday),
		"data-outside": () => flag(isOutside()),
		"data-weekend": () => flag(cal.settings().weekendDays.includes(toZoned(day, timeZone).getDay())),
		"data-ec-day": String(dayStart.getTime()),
		"data-drop-target": dropTarget,
		"data-off": () => flag(off().isOff),
		"data-draft": () => (inDraft() ? "" : null),
		"aria-label": () => fmt(cal, day, cal.settings().i18n.formats.monthCellAriaLabel),
		// border-e is joined outside cn: utils/merge.js reads `border-e` as a
		// border colour and drops it against today's `border-b-primary/40`.
		// TODO(qrp-shadcdn): teach utils/merge.js the logical border widths (border-s/-e).
		class: () => [!row.isLast(col) ? "border-e" : null, cn(
			"group/ec-cell relative flex min-h-0 min-w-0 flex-col overflow-hidden",
			isOutside() && !cal.settings().showOutsideDays && "invisible",
			off().isOff && off().className,
			isToday && cn("bg-primary/3 border-b-primary/40 relative border-b-2", cal.viewConfig().todayClassName),
			cal.viewConfig().dayClassName ? cal.viewConfig().dayClassName(day) : null,
			inDraft() && EVENT_CALENDAR_SLOT_DRAFT.surface,
			classNames(cal).monthCell
		)].filter(Boolean).join(" "),
		onpointerdown: (e) => {
			if(e.target.closest("[data-slot=event-calendar-event]") || e.target.closest("[data-slot=event-calendar-more]")) {
				return;
			}

			gestures.beginCreate(e, day, true);
		},
		onclick: (e) => {
			const s = cal.settings();

			if(wasRecentDrag() || wasRecentChipPress() || !s.onSlotClick) {
				return;
			}

			s.onSlotClick({ date: day, allDay: true, view: "month" }, e);
		}
	},
	when(() => {
		const draft = inDraft();

		return draft ? `${draft.isStart}|${draft.isEnd}` : null;
	}, () => {
		const draft = untracked(inDraft);

		return el("span", {
			"aria-hidden": "true",
			"data-slot": "event-calendar-slot-draft",
			class: cn(
				"pointer-events-none absolute inset-0 z-10",
				EVENT_CALENDAR_SLOT_DRAFT.segment,
				draft.isStart && EVENT_CALENDAR_SLOT_DRAFT.segmentStart,
				draft.isEnd && EVENT_CALENDAR_SLOT_DRAFT.segmentEnd,
				classNames(cal).slotDraft
			)
		}, draft.isStart ? el("span", { class: cn("absolute inset-x-1 bottom-1", EVENT_CALENDAR_SLOT_DRAFT.label) }, () => {
			const current = cal.sel.slotDraft();

			return current ? cal.settings().i18n.functions.formatDayRange({ start: toZoned(current.start, timeZone), end: toZoned(current.end, timeZone) }, { locale: cal.settings().locale }) : "";
		}) : null);
	}),
	custom !== null && custom !== undefined ? custom : [contentNode, footer]);
};

const monthWeek = (cal, view, row) => {
	const week = row.days;
	const timeZone = tzOf(cal);
	const colOffset = () => (view.weekNumbers() ? 1 : 0);

	const rowInfo = memoBy(() => [cal.internals.getIndex(), view.cap()], ([index, cap]) => {
		const dayStartMs = zonedStartOfDay(week[0], timeZone).getTime();
		const match = index.weekRows.find((r) => {
			const startMs = zonedStartOfDay(r.rowStart, timeZone).getTime();
			const endMs = zonedStartOfDay(addDays(toZoned(r.rowStart, timeZone), 7), timeZone).getTime();

			return dayStartMs >= startMs && dayStartMs < endMs;
		});
		const bars = match ? match.bars : EMPTY;
		const rowStartMs = zonedStartOfDay(match ? match.rowStart : week[0], timeZone).getTime();
		const offsets = week.map((d) => Math.round((zonedStartOfDay(d, timeZone).getTime() - rowStartMs) / DAY_MS));
		const covers = (b, dayOffset) => (b.colStart || 0) <= dayOffset && dayOffset < (b.colStart || 0) + (b.colSpan || 1);
		const visibleBars = bars.filter((b) => (b.lane || 0) < cap);

		return {
			bars,
			rowStartMs,
			offsets,
			visibleBars,
			hiddenBarKeysByCol: week.map((_, col) => new Set(bars.filter((b) => (b.lane || 0) >= cap && covers(b, offsets[col])).map((b) => b.occurrence.key))),
			reservedByCol: week.map((_, col) => visibleBars.reduce((max, b) => (covers(b, offsets[col]) ? Math.max(max, (b.lane || 0) + 1) : max), 0))
		};
	});

	const gridPos = (offsets, colStart, colSpan) => {
		const cols = Array.from({ length: colSpan }, (_, i) => offsets.indexOf(colStart + i)).filter((c) => c !== -1);

		return cols.length ? { col: cols[0], span: cols[cols.length - 1] - cols[0] + 1 } : null;
	};

	const dragGhost = () => {
		const drag = cal.sel.drag();

		if(!drag) {
			return null;
		}

		const info = rowInfo();
		const rowStartMs = info.rowStartMs;
		const rowEndMs = rowStartMs + 7 * DAY_MS;
		const startDayMs = zonedStartOfDay(drag.proposedStart, timeZone).getTime();
		const lastDayMs = zonedStartOfDay(new Date(drag.proposedEnd.getTime() - 1), timeZone).getTime();

		if(startDayMs >= rowEndMs || lastDayMs < rowStartMs) {
			return null;
		}

		const startCol = Math.max(0, Math.round((startDayMs - rowStartMs) / DAY_MS));
		const endCol = Math.min(6, Math.round((lastDayMs - rowStartMs) / DAY_MS));
		const isBarGhost = drag.kind !== "move" || drag.proposedAllDay || drag.proposedEnd.getTime() - drag.proposedStart.getTime() > DAY_MS;
		const pos = endCol < startCol ? null : gridPos(info.offsets, startCol, endCol - startCol + 1);
		const source = info.bars.find((b) => b.occurrence.key === drag.occurrence.key);

		if(!pos || !isBarGhost) {
			return null;
		}

		return {
			kind: drag.kind,
			valid: drag.valid,
			occurrence: drag.occurrence,
			proposedStart: drag.proposedStart,
			proposedEnd: drag.proposedEnd,
			colStart: pos.col,
			colSpan: pos.span,
			lane: source ? source.lane || 0 : 0,
			isStart: startDayMs >= rowStartMs,
			isEnd: lastDayMs < rowEndMs,
			color: drag.occurrence.event.color
		};
	};

	const rowCtx = { rowInfo, cap: view.cap, autoFit: view.autoFit, registerProbe: view.registerProbe };
	const rowShape = { days: week, first: row.first, isLast: (col) => col === week.length - 1 };

	return el("div", {
		role: "row",
		"data-slot": "event-calendar-month-row",
		class: cn("relative grid min-h-0 border-b last:border-b-0", classNames(cal).monthRow),
		style: () => ({ gridTemplateColumns: view.columns() })
	},
	when(view.weekNumbers, () => el("div", {
		role: "rowheader",
		"data-slot": "event-calendar-week-number",
		class: cn("text-muted-foreground border-e px-2 pt-1 tabular-nums", classNames(cal).weekNumber)
	}, () => cal.settings().i18n.labels.week(getWeek(toZoned(week[0], timeZone), { locale: cal.settings().locale, weekStartsOn: cal.settings().weekStartsOn })))),
	week.map((day, col) => monthCell(cal, rowCtx, rowShape, day, col)),
	when(() => rowInfo().visibleBars.length > 0 || Boolean(dragGhost()), () => el("div", {
		"data-slot": "event-calendar-month-bar-overlay",
		class: cn("pointer-events-none absolute inset-x-0 top-0 z-10 grid pt-1.5", classNames(cal).monthBarOverlay),
		style: () => ({ gridTemplateColumns: view.columns(), gridAutoRows: "var(--ec-month-bar-h, 1.75rem)" })
	},
	list(() => rowInfo().visibleBars.filter((bar) => gridPos(rowInfo().offsets, bar.colStart || 0, bar.colSpan || 1)).map(box), (item) => item.value.occurrence.key, (item) => {
		const bar = item.value;
		const pos = gridPos(untracked(rowInfo).offsets, bar.colStart || 0, bar.colSpan || 1);

		return el("div", {
			class: cn("pointer-events-auto min-w-0 px-1", classNames(cal).monthBar),
			style: () => ({ gridColumn: `${colOffset() + pos.col + 1} / span ${pos.span}`, gridRow: String((bar.lane || 0) + 1) })
		}, eventChip(cal, bar, "month", { class: "h-[calc(var(--ec-month-bar-h,1.75rem)-0.125rem)]" }));
	}),
	when(() => ghostKey(dragGhost()), () => {
		const ghost = untracked(dragGhost);

		return barGhost(cal, "month", ghost, `${untracked(colOffset) + ghost.colStart + 1} / span ${ghost.colSpan}`, ghost.lane + 1, "1.75rem", week[ghost.colStart] || week[0]);
	}))));
};

/**
 * The month grid.
 *
 * @param {object} cal calendar instance
 * @param {object} [props] `maxEventsPerCell`, `class`
 */
export const EventCalendarMonthView = (cal, props = {}) => {
	const vc = () => cal.viewConfig();
	const weeksMemo = memoBy(() => {
		const s = cal.settings();

		return [getRangeKey(cal.sel.visibleRange()), s.timeZone, s.weekendDays, effectiveViewSettings(cal).weekends];
	}, () => {
		const s = cal.settings();
		const range = cal.sel.visibleRange();
		const days = daysOf(range, s.timeZone);
		const weekends = effectiveViewSettings(cal).weekends;
		const signature = `${getRangeKey(range)}|${weekends}`;

		return Array.from({ length: Math.ceil(days.length / 7) }, (_, i) => days.slice(i * 7, i * 7 + 7))
			.map((row) => (weekends ? row : row.filter((day) => !s.weekendDays.includes(toZoned(day, s.timeZone).getDay()))))
			.map((row, i) => Object.freeze({ key: `${signature}|${i}`, days: row, first: i === 0 }));
	});
	const headerDays = () => (weeksMemo()[0] ? weeksMemo()[0].days : EMPTY);
	const weekNumbers = () => Boolean(effectiveViewSettings(cal).weekNumbers);
	const columns = () => `${weekNumbers() ? "var(--ec-week-number-w, 2.75rem) " : ""}repeat(${headerDays().length}, minmax(0, 1fr))`;
	const capSetting = () => (props.maxEventsPerCell !== undefined ? props.maxEventsPerCell : vc().maxEventsPerCell);
	const contained = () => vc().scrollMode !== "page";
	const autoFit = () => capSetting() === "auto" && contained();
	const measured = state({ cap: null });
	const probes = { content: null, slot: null, observer: null };

	const measureCap = () => {
		const content = probes.content;
		const slot = probes.slot;

		if(!content || !slot) {
			return;
		}

		const laneH = slot.getBoundingClientRect().height;

		if(laneH <= 0) {
			return;
		}

		const cs = getComputedStyle(content);
		const inner = content.clientHeight - (parseFloat(cs.paddingTop) || 0);
		const gap = parseFloat(cs.rowGap) || 0;
		const next = Math.max(1, Math.floor((inner + gap) / laneH));

		if(measured.cap !== next) {
			measured.cap = next;
		}
	};

	const registerProbe = (node) => {
		probes.content = node;

		if(typeof ResizeObserver === "undefined") {
			return;
		}

		if(!probes.observer) {
			probes.observer = new ResizeObserver(() => measureCap());
		}

		probes.observer.disconnect();
		probes.observer.observe(node);
	};

	onDispose(() => {
		if(probes.observer) {
			probes.observer.disconnect();
		}
	});

	const cap = () => {
		const setting = capSetting();

		if(setting !== "auto") {
			return setting;
		}

		return autoFit() && measured.cap !== null ? measured.cap : 3;
	};
	const view = { cap, autoFit, columns, weekNumbers, registerProbe };
	const title = () => cal.settings().i18n.functions.formatTitle("month", {
		date: toZoned(cal.sel.date(), tzOf(cal)),
		activeRange: cal.sel.activeRange(),
		visibleRange: cal.sel.visibleRange(),
		locale: cal.settings().locale
	});

	return el("div", {
		"data-slot": "event-calendar-month-view",
		"data-view": "month",
		role: "grid",
		"aria-label": title,
		class: () => cn("flex flex-col border-t", contained() && "min-h-0 flex-1 overflow-hidden", classNames(cal).monthView, props.class)
	},
	el("div", {
		role: "row",
		"data-slot": "event-calendar-month-header",
		class: cn("@container grid border-b", classNames(cal).monthHeader),
		style: () => ({ gridTemplateColumns: columns() })
	},
	when(weekNumbers, () => el("div", { role: "columnheader", "aria-hidden": "true", class: cn("border-e px-2 py-1.5", classNames(cal).weekNumber) })),
	list(() => headerDays().map(box), (item) => item.value.getTime(), (item) => {
		const day = item.value;
		const custom = vc().renderDayHeader ? vc().renderDayHeader({ day, view: "month", isToday: isTodayDay(cal, day) }) : null;

		return el("div", {
			role: "columnheader",
			class: cn("text-muted-foreground truncate px-2 py-1.5 font-medium", classNames(cal).monthDayHeader)
		}, custom !== null && custom !== undefined ? custom : [
			el("span", { class: "@max-[36rem]:hidden" }, () => fmt(cal, day, cal.settings().i18n.formats.monthDayHeader)),
			el("span", { class: "hidden @max-[36rem]:inline" }, () => fmt(cal, day, cal.settings().i18n.formats.monthDayHeaderNarrow))
		]);
	})),
	el("div", {
		"data-slot": "event-calendar-month-body",
		class: () => cn("grid", contained() && "min-h-0 flex-1", classNames(cal).monthBody),
		style: () => ({
			gridTemplateRows: contained()
				? `repeat(${weeksMemo().length}, minmax(0, 1fr))`
				: `repeat(${weeksMemo().length}, minmax(var(--ec-month-row-min-h, 8rem), auto))`
		})
	}, list(weeksMemo, (row) => row.key, (row) => monthWeek(cal, view, row))),
	when(autoFit, () => {
		const slot = el("div", {
			"aria-hidden": "true",
			class: "pointer-events-none invisible absolute h-[var(--ec-month-bar-h,1.75rem)] w-0"
		});

		probes.slot = slot;

		return slot;
	}));
};

/* ------------------------------------------------------------------ time grid */

const useNow = (intervalMs) => {
	const clock = state({ now: Date.now() });

	if(typeof window === "undefined") {
		return () => new Date(clock.now);
	}

	const tick = () => {
		clock.now = Date.now();
	};
	const id = setInterval(tick, intervalMs);

	document.addEventListener("visibilitychange", tick);
	window.addEventListener("focus", tick);
	onDispose(() => {
		clearInterval(id);
		document.removeEventListener("visibilitychange", tick);
		window.removeEventListener("focus", tick);
	});

	return () => new Date(clock.now);
};

/** The red "now" line across the time track. */
export const nowIndicator = (cal, days, startHour, endHour) => {
	const now = useNow(cal.viewConfig().nowIndicatorInterval);
	const position = () => {
		const current = now();
		const timeZone = tzOf(cal);
		const todayIndex = days.findIndex((day) => getDayKey(day, timeZone) === getDayKey(current, timeZone));

		if(todayIndex === -1) {
			return null;
		}

		const minutes = differenceInMinutes(current, zonedStartOfDay(current, timeZone));

		if(minutes < startHour * 60 || minutes > endHour * 60) {
			return null;
		}

		return { todayIndex, top: minutes / 60 - startHour };
	};

	// Keyed by column as a string: a bare index 0 (day/resource views) is falsy
	// and when() would render nothing.
	return when(() => (position() ? String(position().todayIndex) : null), (key) => {
		const todayIndex = Number(key);
		const vc = cal.viewConfig();
		const top = () => `calc(var(--ec-hour-height) * ${position() ? position().top : 0})`;

		if(vc.renderNowIndicator) {
			return el("div", { class: "pointer-events-none absolute inset-x-0 z-40", style: () => ({ top: top() }) }, vc.renderNowIndicator({ time: untracked(now) }));
		}

		const columnWidthPct = 100 / days.length;

		return el("div", {
			"data-slot": "event-calendar-now-indicator",
			class: "pointer-events-none absolute inset-x-0 z-40",
			style: () => ({ top: top() })
		},
		el("div", { class: "bg-destructive/40 absolute start-(--ec-gutter-width,4.5rem) end-0 h-px" }),
		el("div", {
			class: "absolute h-px",
			style: {
				left: `calc(var(--ec-gutter-width, 4.5rem) + (100% - var(--ec-gutter-width, 4.5rem)) * ${(todayIndex * columnWidthPct) / 100})`,
				width: `calc((100% - var(--ec-gutter-width, 4.5rem)) * ${columnWidthPct / 100})`
			}
		},
		el("div", { class: "bg-destructive absolute inset-x-0 top-0 h-px" }),
		el("div", { class: "bg-destructive absolute -start-1 top-0 size-1.5 -translate-y-1/2 rounded-full" })));
	});
};

/** The hour labels down the left of the time track. */
export const timeGutter = (cal, referenceDay, startHour, endHour, interval) => {
	const slots = Array.from({ length: Math.max(0, Math.ceil((endHour * 60 - startHour * 60) / interval)) }, (_, i) => startHour * 60 + i * interval);

	return el("div", {
		"data-slot": "event-calendar-time-gutter",
		class: cn("relative w-(--ec-gutter-width,4.5rem) shrink-0 border-e", classNames(cal).timeGutter)
	}, slots.map((minutes) => {
		const time = addMinutes(zonedStartOfDay(referenceDay, tzOf(cal)), minutes);
		const vc = cal.viewConfig();
		const custom = vc.renderTimeGutterSlot ? vc.renderTimeGutterSlot({ time, hour: Math.floor(minutes / 60), minute: minutes % 60 }) : null;
		const labelFormat = () => (interval % 60 === 0 ? cal.settings().i18n.formats.timeGutter : cal.settings().i18n.formats.timeGutterMinute);
		const showDefault = (custom === null || custom === undefined) && minutes > startHour * 60;

		return el("div", { class: "relative", style: { height: `calc(var(--ec-hour-height) * ${interval / 60})` } },
			custom !== null && custom !== undefined || showDefault
				? el("span", { class: cn("text-muted-foreground absolute end-2.5 -top-2", classNames(cal).timeGutterLabel) },
					showDefault ? () => format(time, labelFormat(), { locale: cal.settings().locale }) : custom)
				: null);
	}));
};

const timedChipClass = (cal, minutes) => cn(
	minutes < cal.viewConfig().compactEventMinutes ? "h-full gap-1 py-0 leading-4" : "h-full flex-col items-start justify-start gap-0 py-1",
	classNames(cal).timedChip
);

/** Timed chips, ghost and draft inside one minute column (day or resource). */
const columnBody = (cal, view, opts) => {
	const { day, boundsStartMin, boundsEndMin, segments, ghost, draft } = opts;
	const timeZone = tzOf(cal);

	return [
		list(() => segments().map(box), (item) => item.value.occurrence.key, (item) => {
			const segment = item.value;
			const startMin = Math.max(segment.startMin || 0, boundsStartMin);
			const endMin = Math.min(segment.endMin === undefined ? startMin : segment.endMin, boundsEndMin);
			const columnCount = segment.columnCount || 1;
			const column = segment.column || 0;
			const span = segment.columnSpan || 1;
			const zIndex = segment.occurrence.event.zIndex !== undefined ? segment.occurrence.event.zIndex : 10 + column;

			return el("div", {
				class: "absolute z-(--ec-z) min-h-(--ec-event-min-h,1.5rem) px-0.5 hover:z-40",
				style: Object.assign(minuteBlockStyle(startMin, endMin, boundsStartMin), {
					left: `calc(${EVENT_TRACK_WIDTH} * ${column / columnCount})`,
					width: `calc(${EVENT_TRACK_WIDTH} * ${span / columnCount})`,
					"--ec-z": String(zIndex)
				})
			}, eventChip(cal, segment, view, { class: cn(columnCount > 1 && "ring-background ring-1", timedChipClass(cal, endMin - startMin)) }));
		}),
		when(() => {
			const current = ghost();

			return current ? [current.kind, current.valid, current.window[0], current.window[1], current.proposedStart.getTime(), current.proposedEnd.getTime()].join("|") : null;
		}, () => {
			const current = untracked(ghost);

			return el("div", {
				"data-slot": "event-calendar-drag-ghost",
				"data-kind": current.kind,
				"data-drop-invalid": flag(!current.valid),
				class: cn(
					"pointer-events-none absolute inset-x-0.5 z-50 min-h-(--ec-event-min-h,1.5rem)",
					current.kind === "move"
						? cn(EVENT_CALENDAR_GHOST.move, !current.valid && EVENT_CALENDAR_GHOST.invalid)
						: cn(EVENT_CALENDAR_GHOST.resize, !current.valid && EVENT_CALENDAR_GHOST.invalidResize),
					classNames(cal).dragGhost
				),
				style: Object.assign(minuteBlockStyle(current.window[0], current.window[1], boundsStartMin), { "--ec-event-color": current.color || "var(--color-primary)" })
			}, current.kind === "move" ? null : eventChip(cal, {
				occurrence: Object.assign({}, current.occurrence, { start: current.proposedStart, end: current.proposedEnd, allDay: false }),
				day,
				isStart: true,
				isEnd: true,
				continuesBefore: false,
				continuesAfter: false,
				startMin: current.window[0],
				endMin: current.window[1]
			}, view, { preview: true, class: cn(timedChipClass(cal, current.window[1] - current.window[0]), "inset-ring-0", !current.valid && EVENT_CALENDAR_GHOST.invalidContent) }));
		}),
		when(() => {
			const current = draft();

			return current ? current.window.join("|") : null;
		}, () => {
			const current = untracked(draft);

			return el("div", {
				"data-slot": "event-calendar-slot-draft",
				class: cn(EVENT_CALENDAR_SLOT_DRAFT.box, "pointer-events-none absolute inset-x-0.5 z-40 overflow-hidden", classNames(cal).slotDraft),
				style: minuteBlockStyle(current.window[0], current.window[1], boundsStartMin)
			}, el("span", { class: cn("block", EVENT_CALENDAR_SLOT_DRAFT.label) }, () => {
				const range = draft();

				return range ? cal.settings().i18n.functions.formatEventTime(toZoned(range.start, timeZone), toZoned(range.end, timeZone), false, { locale: cal.settings().locale }) : "";
			}));
		})
	];
};

const columnBounds = (cal, day, startHour, endHour) => {
	const timeZone = tzOf(cal);
	const totalMinutes = getDayTotalMinutes(day, timeZone);
	const boundsStartMin = startHour * 60;
	const boundsEndMin = Math.min(endHour * 60, totalMinutes);

	return { totalMinutes, boundsStartMin, boundsEndMin, boundsMinutes: Math.max(60, boundsEndMin - boundsStartMin) };
};

const slotClick = (cal, e, dayStart, bounds, extra) => {
	const s = cal.settings();

	if(e.target !== e.currentTarget || wasRecentDrag() || wasRecentChipPress() || !s.onSlotClick) {
		return;
	}

	const rect = e.currentTarget.getBoundingClientRect();
	const pxPerMinute = rect.height / bounds.boundsMinutes;
	const minutes = snapMinutes(bounds.boundsStartMin + (e.clientY - rect.top) / pxPerMinute, s.snapDuration);
	const clamped = Math.min(Math.max(minutes, bounds.boundsStartMin), bounds.boundsEndMin - s.slotDuration);

	s.onSlotClick(Object.assign({ date: addMinutes(dayStart, clamped), end: addMinutes(dayStart, clamped + s.slotDuration), allDay: false }, extra), e);
};

const dayColumn = (cal, view, day, startHour, endHour, interval) => {
	const timeZone = tzOf(cal);
	const gestures = gesturesFor(cal);
	const dayStart = zonedStartOfDay(day, timeZone);
	const dayEnd = addDays(toZoned(dayStart, timeZone), 1);
	const bounds = columnBounds(cal, day, startHour, endHour);
	const { boundsStartMin, boundsEndMin, boundsMinutes } = bounds;
	const isToday = isTodayDay(cal, day);
	const off = () => offDayState(cal, day);

	const windowFor = (start, end) => {
		if(start >= dayEnd || end <= dayStart) {
			return null;
		}

		const from = Math.max(differenceInMinutes(start > dayStart ? start : dayStart, dayStart), boundsStartMin);
		const to = Math.min(differenceInMinutes(end < dayEnd ? end : dayEnd, dayStart), boundsEndMin);

		return to > from ? [from, to] : null;
	};

	const segments = memoBy(() => [bucketOf(cal, day).timed], ([timed]) => {
		const visible = timed.filter((segment) => {
			const startMin = Math.max(segment.startMin || 0, boundsStartMin);
			const endMin = Math.min(segment.endMin === undefined ? startMin : segment.endMin, boundsEndMin);

			return endMin > boundsStartMin && startMin < boundsEndMin;
		});

		if(visible.length === timed.length) {
			return timed;
		}

		const clones = visible.map((segment) => Object.assign({}, segment));

		packTimedSegments(clones);

		return clones;
	});

	const ghost = () => {
		const drag = cal.sel.drag();
		const window = drag && !drag.proposedDayGranular ? windowFor(drag.proposedStart, drag.proposedEnd) : null;

		return window ? Object.assign({ window, color: drag.occurrence.event.color }, drag) : null;
	};

	const draft = () => {
		const current = cal.sel.slotDraft();
		const window = current && !current.allDay ? windowFor(current.start, current.end) : null;

		return window ? { window, start: current.start, end: current.end } : null;
	};

	const vc = cal.viewConfig();

	return el("div", {
		"data-slot": "event-calendar-day-column",
		"data-today": flag(isToday),
		"data-off": () => flag(off().isOff),
		"data-ec-day": String(dayStart.getTime()),
		"data-ec-bounds-start": String(boundsStartMin),
		"data-ec-bounds-end": String(boundsEndMin),
		role: "group",
		"aria-label": () => fmt(cal, day, cal.settings().i18n.formats.dayAria),
		class: () => cn(
			"relative min-w-0 border-e last:border-e-0",
			off().isOff && off().className,
			isToday && cal.viewConfig().todayClassName,
			cal.viewConfig().dayClassName ? cal.viewConfig().dayClassName(day) : null,
			classNames(cal).dayColumn
		),
		style: {
			height: `calc(var(--ec-hour-height) * ${boundsMinutes / 60})`,
			backgroundImage: SLOT_LINES(interval)
		},
		onpointerdown: (e) => {
			if(e.target === e.currentTarget) {
				gestures.beginCreate(e, day, false);
			}
		},
		onclick: (e) => slotClick(cal, e, dayStart, bounds, { view })
	},
	vc.renderDayColumnBackground
		? el("div", { class: "pointer-events-none absolute inset-0" }, vc.renderDayColumnBackground({ day, boundsStartMin, boundsEndMin, totalMinutes: bounds.totalMinutes }))
		: null,
	columnBody(cal, view, { day, boundsStartMin, boundsEndMin, segments, ghost, draft }));
};

const allDayBarsOf = (cal, days) => {
	const byDay = cal.internals.getIndex().byDay;
	const timeZone = tzOf(cal);
	const merged = new Map();

	days.forEach((day, col) => {
		(byDay.get(getDayKey(day, timeZone)) || EMPTY_BUCKET).allDay.forEach((seg) => {
			const bar = merged.get(seg.occurrence.key);

			if(bar) {
				bar.colEnd = col;
				bar.isEnd = seg.isEnd;
			} else {
				merged.set(seg.occurrence.key, { seg, colStart: col, colEnd: col, isStart: seg.isStart, isEnd: seg.isEnd, lane: 0 });
			}
		});
	});

	const packed = Array.from(merged.values()).sort((a, b) => a.colStart - b.colStart || b.colEnd - b.colStart - (a.colEnd - a.colStart) ||
		a.seg.occurrence.key.localeCompare(b.seg.occurrence.key));
	const lanes = [];

	packed.forEach((bar) => {
		const covered = Array.from({ length: bar.colEnd - bar.colStart + 1 }, (_, i) => bar.colStart + i);
		let lane = 0;

		while(lanes[lane] && covered.some((c) => lanes[lane][c])) {
			lane += 1;
		}

		lanes[lane] = lanes[lane] || new Array(days.length).fill(false);
		covered.forEach((c) => {
			lanes[lane][c] = true;
		});
		bar.lane = lane;
	});

	return {
		bars: packed.map((bar) => Object.assign({}, bar.seg, {
			isStart: bar.isStart,
			isEnd: bar.isEnd,
			continuesBefore: !bar.isStart,
			continuesAfter: !bar.isEnd,
			colStart: bar.colStart,
			colSpan: bar.colEnd - bar.colStart + 1,
			lane: bar.lane
		})),
		laneCount: lanes.length
	};
};

const allDayCell = (cal, view, day) => {
	const timeZone = tzOf(cal);
	const gestures = gesturesFor(cal);
	const dayStart = zonedStartOfDay(day, timeZone);
	const dayEnd = addDays(toZoned(dayStart, timeZone), 1);
	const off = () => offDayState(cal, day);
	const dropTarget = () => {
		const drag = cal.sel.drag();

		if(!drag || !drag.proposedDayGranular || !(drag.proposedStart < dayEnd && drag.proposedEnd > dayStart)) {
			return null;
		}

		return drag.valid ? "valid" : "invalid";
	};
	const inDraft = () => {
		const draft = cal.sel.slotDraft();

		if(!draft || !draft.allDay || draft.start >= dayEnd || draft.end <= dayStart) {
			return null;
		}

		return { isStart: draft.start >= dayStart, isEnd: draft.end <= dayEnd };
	};

	return el("div", {
		"data-slot": "event-calendar-all-day-cell",
		"data-ec-day": String(dayStart.getTime()),
		"data-drop-target": dropTarget,
		"data-off": () => flag(off().isOff),
		class: () => {
			const draft = inDraft();

			return cn(
				"relative flex min-w-0 flex-col gap-0.5 border-e px-1 py-1.5 last:border-e-0",
				off().isOff && off().className,
				cal.viewConfig().dayClassName ? cal.viewConfig().dayClassName(day) : null,
				draft && cn(
					EVENT_CALENDAR_SLOT_DRAFT.surface,
					EVENT_CALENDAR_SLOT_DRAFT.segment,
					draft.isStart && EVENT_CALENDAR_SLOT_DRAFT.segmentStart,
					draft.isEnd && EVENT_CALENDAR_SLOT_DRAFT.segmentEnd,
					classNames(cal).slotDraft
				),
				classNames(cal).allDayCell
			);
		},
		onpointerdown: (e) => {
			if(e.target === e.currentTarget) {
				gestures.beginCreate(e, day, true);
			}
		},
		onclick: (e) => {
			const s = cal.settings();

			if(e.target === e.currentTarget && !wasRecentDrag() && !wasRecentChipPress() && s.onSlotClick) {
				s.onSlotClick({ date: dayStart, allDay: true, view }, e);
			}
		}
	}, when(() => Boolean(inDraft() && inDraft().isStart), () => el("span", {
		"aria-hidden": "true",
		class: cn("pointer-events-none absolute inset-x-1 top-1/2 -translate-y-1/2", EVENT_CALENDAR_SLOT_DRAFT.label)
	}, () => {
		const draft = cal.sel.slotDraft();

		return draft ? cal.settings().i18n.functions.formatDayRange({ start: toZoned(draft.start, timeZone), end: toZoned(draft.end, timeZone) }, { locale: cal.settings().locale }) : "";
	})));
};

const allDayBars = (cal, view, days, columns) => {
	const timeZone = tzOf(cal);
	const barsInfo = memoBy(() => [cal.internals.getIndex()], () => allDayBarsOf(cal, days));
	const dragGhost = () => {
		const drag = cal.sel.drag();

		if(!drag || !drag.proposedDayGranular) {
			return null;
		}

		const startMs = zonedStartOfDay(drag.proposedStart, timeZone).getTime();
		const lastMs = zonedStartOfDay(new Date(drag.proposedEnd.getTime() - 1), timeZone).getTime();
		const cols = days.map((day, i) => [zonedStartOfDay(day, timeZone).getTime(), i]).filter(([t]) => t >= startMs && t <= lastMs).map(([, i]) => i);

		if(!cols.length) {
			return null;
		}

		const colStart = cols[0];
		const colEnd = cols[cols.length - 1];
		const info = barsInfo();
		const source = info.bars.find((s) => s.occurrence.key === drag.occurrence.key);

		return {
			kind: drag.kind,
			valid: drag.valid,
			occurrence: drag.occurrence,
			proposedStart: drag.proposedStart,
			proposedEnd: drag.proposedEnd,
			colStart,
			colSpan: colEnd - colStart + 1,
			lane: source ? source.lane : info.laneCount,
			isStart: zonedStartOfDay(days[colStart], timeZone).getTime() <= startMs,
			isEnd: zonedStartOfDay(days[colEnd], timeZone).getTime() >= lastMs,
			color: drag.occurrence.event.color
		};
	};
	const effectiveLanes = () => Math.max(barsInfo().laneCount, dragGhost() ? dragGhost().lane + 1 : 0);

	return el("div", { class: "relative min-w-0 flex-1" },
		el("div", {
			class: "grid h-full",
			style: () => ({ gridTemplateColumns: columns, minHeight: `calc(${Math.max(effectiveLanes(), 1)} * var(--ec-month-bar-h, 1.625rem) + 0.625rem)` })
		}, days.map((day) => allDayCell(cal, view, day))),
		when(() => barsInfo().bars.length > 0 || Boolean(dragGhost()), () => el("div", {
			"data-slot": "event-calendar-all-day-bar-overlay",
			class: "pointer-events-none absolute inset-x-0 top-0 grid pt-1.5",
			style: { gridTemplateColumns: columns, gridAutoRows: "var(--ec-month-bar-h, 1.625rem)" }
		},
		list(() => barsInfo().bars.map(box), (item) => item.value.occurrence.key, (item) => {
			const segment = item.value;

			return el("div", {
				class: cn("pointer-events-auto min-w-0 px-1", classNames(cal).monthBar),
				style: { gridColumn: `${(segment.colStart || 0) + 1} / span ${segment.colSpan || 1}`, gridRow: String((segment.lane || 0) + 1) }
			}, eventChip(cal, segment, view, { class: "h-[calc(var(--ec-month-bar-h,1.625rem)-0.125rem)]" }));
		}),
		when(() => ghostKey(dragGhost()), () => {
			const ghost = untracked(dragGhost);

			return barGhost(cal, view, ghost, `${ghost.colStart + 1} / span ${ghost.colSpan}`, ghost.lane + 1, "1.625rem", days[ghost.colStart] || days[0]);
		}))));
};

const allDayLabel = (cal) => el("div", {
	class: cn("text-muted-foreground w-(--ec-gutter-width,4.5rem) shrink-0 border-e ps-2 pe-2.5 pt-1.5", classNames(cal).allDayLabel)
}, el("span", { class: "flex h-[calc(var(--ec-month-bar-h,1.625rem)-0.125rem)] items-center justify-end" }, () => cal.settings().i18n.labels.allDay));

/**
 * Initial scroll to `scrollToHour` and api.scrollToTime, once the scroller is
 * laid out (the React port does it in an effect after mount).
 */
const wireScroll = (cal, scroller, startHour, interval) => {
	const state0 = { done: false };
	const scrollTo = (minutes) => {
		const viewport = scroller.querySelector("[data-slot=scroll-area-viewport]");
		const slotRow = scroller.querySelector("[data-slot=event-calendar-time-gutter] > div");
		const slotPx = (slotRow && slotRow.getBoundingClientRect().height) || 64;

		if(viewport) {
			viewport.scrollTo({ top: Math.max(0, (minutes - startHour * 60) * (slotPx / interval) - 12) });
		}
	};
	const sync = () => {
		const viewport = scroller.querySelector("[data-slot=scroll-area-viewport]");
		const root = scroller.closest("[data-slot=event-calendar-time-grid], [data-slot=event-calendar-resource-view]");

		if(root) {
			root.style.setProperty("--ec-scrollbar-w", `${viewport ? viewport.offsetWidth - viewport.clientWidth : 0}px`);
		}
	};

	cal.internals.registerScrollHandler((time) => {
		const minutes = typeof time === "number"
			? time
			: toZoned(time, tzOf(cal)).getHours() * 60 + toZoned(time, tzOf(cal)).getMinutes();

		scrollTo(minutes);
	});

	if(typeof ResizeObserver !== "undefined") {
		const observer = new ResizeObserver(() => {
			if(!scroller.isConnected) {
				return;
			}

			if(!state0.done) {
				state0.done = true;
				scrollTo(cal.viewConfig().scrollToHour * 60);
			}

			sync();
		});

		observer.observe(scroller);
		onDispose(() => observer.disconnect());
	}

	onDispose(() => cal.internals.registerScrollHandler(null));
};

/**
 * A full-height ScrollArea whose viewport is not a tab stop of its own, like
 * Radix's: a press on the grid inside it then leaves focus where it was
 * instead of moving it to the viewport.
 */
const viewScrollArea = (child) => {
	const area = ScrollArea({ class: "h-full" }, child);

	area.querySelectorAll("[data-slot=scroll-area-viewport]").forEach((viewport) => viewport.removeAttribute("tabindex"));

	return area;
};

const scrollTrack = (cal, track) => (cal.viewConfig().scrollbars === "native"
	? el("div", { "data-slot": "scroll-area-viewport", "data-ec-native-scroll": "", class: "h-full overflow-y-auto" }, track)
	: viewScrollArea(track));

const clampInterval = (cal, interval) => Math.min(Math.max(interval !== undefined ? interval : cal.viewConfig().interval, 5), 240);

/**
 * The week / day / N-days time grid.
 *
 * @param {object} cal calendar instance
 * @param {object} props `view` ("week"|"day"|"days"), `dayStartHour`, `dayEndHour`, `showAllDay`, `interval`, `class`
 */
export const EventCalendarTimeGrid = (cal, props = {}) => {
	const view = props.view || "week";
	const contained = () => cal.viewConfig().scrollMode !== "page";
	const showAllDay = props.showAllDay !== false;
	const days = memoBy(() => {
		const s = cal.settings();

		return [getRangeKey(cal.sel.visibleRange()), s.timeZone, s.weekendDays, effectiveViewSettings(cal).weekends];
	}, () => {
		const s = cal.settings();
		const result = daysOf(cal.sel.visibleRange(), s.timeZone);

		if(effectiveViewSettings(cal).weekends || view === "day") {
			return result;
		}

		const filtered = result.filter((day) => !s.weekendDays.includes(toZoned(day, s.timeZone).getDay()));

		return filtered.length ? filtered : result;
	});
	const columnsOf = (list0) => `repeat(${list0.length}, minmax(var(--ec-day-col-min,0px), 1fr))`;
	const shape = () => {
		const s = cal.settings();
		const startHour = props.dayStartHour !== undefined ? props.dayStartHour : s.dayStartHour;
		const endHour = props.dayEndHour !== undefined ? props.dayEndHour : s.dayEndHour;

		return { startHour, endHour, interval: clampInterval(cal, props.interval), days: days() };
	};
	const shapeKey = () => {
		const current = shape();

		return [current.startHour, current.endHour, current.interval, current.days.map((d) => d.getTime()).join(",")].join("|");
	};

	const track = (current) => el("div", { class: "relative flex" },
		timeGutter(cal, current.days[0] || new Date(), current.startHour, current.endHour, current.interval),
		el("div", { class: "grid min-w-0 flex-1", style: { gridTemplateColumns: columnsOf(current.days) } },
			current.days.map((day) => dayColumn(cal, view, day, current.startHour, current.endHour, current.interval))),
		when(() => effectiveViewSettings(cal).nowIndicator, () => nowIndicator(cal, current.days, current.startHour, current.endHour)));

	const dayHeader = (day) => {
		const isToday = isTodayDay(cal, day);
		const vc = cal.viewConfig();
		const custom = vc.renderDayHeader ? vc.renderDayHeader({ day, view, isToday }) : null;

		return el("div", {
			"data-slot": "event-calendar-day-header",
			"data-today": flag(isToday),
			class: cn("data-today:text-primary min-w-0 truncate border-e px-2 py-1.5 font-medium last:border-e-0", isToday && vc.todayClassName)
		}, custom !== null && custom !== undefined ? custom : () => fmt(cal, day, cal.settings().i18n.formats.timeGridDayHeader));
	};

	return el("div", {
		"data-slot": "event-calendar-time-grid",
		"data-view": view,
		class: () => cn("flex flex-col border-t", contained() && "min-h-0 flex-1 overflow-hidden", classNames(cal).timeGrid, props.class),
		style: { "--ec-hour-height": "4rem" }
	},
	el("div", {
		class: () => cn("flex border-b pe-(--ec-scrollbar-w,0px)", !contained() && "bg-background sticky top-(--ec-sticky-offset,0px) z-20", classNames(cal).timeGridHeader)
	},
	el("div", { class: "w-(--ec-gutter-width,4.5rem) shrink-0 border-e" }),
	el("div", { class: "grid min-w-0 flex-1", style: () => ({ gridTemplateColumns: columnsOf(days()) }) },
		list(() => days().map(box), (item) => item.value.getTime(), (item) => dayHeader(item.value)))),
	showAllDay ? el("div", {
		"data-slot": "event-calendar-all-day-section",
		class: cn("flex border-b pe-(--ec-scrollbar-w,0px)", classNames(cal).allDaySection)
	}, when(() => days().map((d) => d.getTime()).join(","), () => {
		const current = untracked(days);
		const vc = cal.viewConfig();

		if(vc.renderAllDaySection) {
			return vc.renderAllDaySection({ days: current, segments: untracked(() => current.flatMap((day) => bucketOf(cal, day).allDay)) });
		}

		return [allDayLabel(cal), allDayBars(cal, view, current, columnsOf(current))];
	})) : null,
	when(shapeKey, () => {
		const current = untracked(shape);

		if(!untracked(contained)) {
			return track(current);
		}

		const scroller = el("div", { class: "min-h-0 flex-1" }, scrollTrack(cal, track(current)));

		wireScroll(cal, scroller, current.startHour, current.interval);

		return scroller;
	}));
};

export const EventCalendarWeekView = (cal, props = {}) => EventCalendarTimeGrid(cal, Object.assign({}, props, { view: "week" }));
export const EventCalendarDayView = (cal, props = {}) => EventCalendarTimeGrid(cal, Object.assign({}, props, { view: "day" }));
export const EventCalendarDaysView = (cal, props = {}) => EventCalendarTimeGrid(cal, Object.assign({}, props, { view: "days" }));

/* -------------------------------------------------------------- resource view */

const resourceAllDayCell = (cal, resource, day) => {
	const timeZone = tzOf(cal);
	const gestures = gesturesFor(cal);
	const dayStart = zonedStartOfDay(day, timeZone);
	const dayEnd = addDays(toZoned(dayStart, timeZone), 1);
	const off = () => offDayState(cal, day);
	const dropTarget = () => {
		const drag = cal.sel.drag();

		if(!drag || !drag.proposedDayGranular || !(drag.proposedStart < dayEnd && drag.proposedEnd > dayStart)) {
			return null;
		}

		return drag.valid ? "valid" : "invalid";
	};
	const inDraft = () => {
		const draft = cal.sel.slotDraft();

		return Boolean(draft && draft.allDay && draft.start < dayEnd && draft.end > dayStart);
	};
	const mine = () => bucketOf(cal, day).allDay.filter((segment) => segment.occurrence.event.resourceId === resource.id);

	return el("div", {
		"data-slot": "event-calendar-all-day-cell",
		"data-ec-day": String(dayStart.getTime()),
		"data-drop-target": dropTarget,
		"data-off": () => flag(off().isOff),
		class: () => cn(
			"relative flex min-h-[calc(var(--ec-month-bar-h,1.625rem)+0.625rem)] min-w-0 flex-col gap-0.5 border-e px-1 py-1.5 last:border-e-0",
			off().isOff && off().className,
			cal.viewConfig().dayClassName ? cal.viewConfig().dayClassName(day) : null,
			inDraft() && cn(EVENT_CALENDAR_SLOT_DRAFT.surface, EVENT_CALENDAR_SLOT_DRAFT.segment, EVENT_CALENDAR_SLOT_DRAFT.segmentStart, EVENT_CALENDAR_SLOT_DRAFT.segmentEnd, classNames(cal).slotDraft),
			classNames(cal).allDayCell
		),
		onpointerdown: (e) => {
			if(e.target === e.currentTarget) {
				gestures.beginCreate(e, day, true);
			}
		},
		onclick: (e) => {
			const s = cal.settings();

			if(e.target === e.currentTarget && !wasRecentDrag() && !wasRecentChipPress() && s.onSlotClick) {
				s.onSlotClick({ date: dayStart, allDay: true, view: "resource", resourceId: resource.id }, e);
			}
		}
	},
	list(() => mine().map(box), (item) => item.value.occurrence.key, (item) => eventChip(cal, item.value, "resource", { class: "h-[calc(var(--ec-month-bar-h,1.625rem)-0.125rem)]" })),
	when(dropTarget, (target) => el("span", {
		"aria-hidden": "true",
		"data-slot": "event-calendar-drop-indicator",
		"data-drop-target": target,
		class: cn("pointer-events-none absolute inset-0.5 z-10 rounded-sm border border-dashed", target === "valid" ? "border-primary/50" : "border-destructive/60", classNames(cal).dropIndicator)
	})));
};

const resourceColumn = (cal, resource, day, startHour, endHour, interval) => {
	const timeZone = tzOf(cal);
	const gestures = gesturesFor(cal);
	const dayStart = zonedStartOfDay(day, timeZone);
	const bounds = columnBounds(cal, day, startHour, endHour);
	const { boundsStartMin, boundsEndMin, boundsMinutes } = bounds;
	const isToday = isTodayDay(cal, day);
	const off = () => offDayState(cal, day);
	const segments = memoBy(() => [bucketOf(cal, day).timed], ([timed]) => {
		const mine = timed.filter((segment) => {
			if(segment.occurrence.event.resourceId !== resource.id) {
				return false;
			}

			const startMin = Math.max(segment.startMin || 0, boundsStartMin);
			const endMin = Math.min(segment.endMin === undefined ? startMin : segment.endMin, boundsEndMin);

			return endMin > boundsStartMin && startMin < boundsEndMin;
		}).map((segment) => Object.assign({}, segment));

		packTimedSegments(mine);

		return mine;
	});
	const ghost = () => {
		const drag = cal.sel.drag();

		if(!drag || drag.proposedDayGranular) {
			return null;
		}

		const target = drag.proposedResourceId !== undefined ? drag.proposedResourceId : drag.occurrence.event.resourceId;

		if(target !== resource.id) {
			return null;
		}

		const from = Math.max((drag.proposedStart.getTime() - dayStart.getTime()) / 60000, boundsStartMin);
		const to = Math.min((drag.proposedEnd.getTime() - dayStart.getTime()) / 60000, boundsEndMin);

		return to <= from ? null : Object.assign({ window: [from, to], color: drag.occurrence.event.color }, drag);
	};
	const draft = () => {
		const current = cal.sel.slotDraft();

		if(!current || current.allDay || current.resourceId !== resource.id) {
			return null;
		}

		const from = Math.max((current.start.getTime() - dayStart.getTime()) / 60000, boundsStartMin);
		const to = Math.min((current.end.getTime() - dayStart.getTime()) / 60000, boundsEndMin);

		return to > from ? { window: [from, to], start: current.start, end: current.end } : null;
	};

	return el("div", {
		"data-slot": "event-calendar-day-column",
		"data-today": flag(isToday),
		"data-off": () => flag(off().isOff),
		"data-ec-day": String(dayStart.getTime()),
		"data-ec-bounds-start": String(boundsStartMin),
		"data-ec-bounds-end": String(boundsEndMin),
		"data-ec-resource": resource.id,
		"data-drop-target": () => {
			const current = ghost();

			return current ? (current.valid ? "valid" : "invalid") : null;
		},
		role: "group",
		"aria-label": resource.title,
		class: () => cn(
			"relative min-w-0 border-e last:border-e-0",
			off().isOff && off().className,
			isToday && cal.viewConfig().todayClassName,
			cal.viewConfig().dayClassName ? cal.viewConfig().dayClassName(day) : null,
			classNames(cal).dayColumn
		),
		style: {
			height: `calc(var(--ec-hour-height) * ${boundsMinutes / 60})`,
			backgroundImage: SLOT_LINES(interval)
		},
		onpointerdown: (e) => {
			if(e.target === e.currentTarget) {
				gestures.beginCreate(e, day, false);
			}
		},
		onclick: (e) => slotClick(cal, e, dayStart, bounds, { view: "resource", resourceId: resource.id })
	}, columnBody(cal, "resource", { day, boundsStartMin, boundsEndMin, segments, ghost, draft }));
};

/**
 * Leaf resources as booking columns for the anchor day.
 *
 * @param {object} cal calendar instance
 * @param {object} [props] `dayStartHour`, `dayEndHour`, `showAllDay`, `interval`, `class`
 */
export const EventCalendarResourceView = (cal, props = {}) => {
	const contained = () => cal.viewConfig().scrollMode !== "page";
	const showAllDay = props.showAllDay !== false;
	const resources = memoBy(() => [cal.settings().resources], ([all]) => flattenResources(all)
		.filter(({ resource }) => !(resource.children && resource.children.length))
		.map(({ resource }) => resource));
	const columns = () => `repeat(${resources().length || 1}, minmax(var(--ec-resource-col-min,8rem), 1fr))`;
	const shape = () => {
		const s = cal.settings();

		return {
			day: zonedStartOfDay(cal.sel.date(), s.timeZone),
			startHour: props.dayStartHour !== undefined ? props.dayStartHour : s.dayStartHour,
			endHour: props.dayEndHour !== undefined ? props.dayEndHour : s.dayEndHour,
			interval: clampInterval(cal, props.interval),
			resources: resources()
		};
	};
	const shapeKey = () => {
		const current = shape();

		return [current.day.getTime(), current.startHour, current.endHour, current.interval, current.resources.map((r) => r.id).join(",")].join("|");
	};

	return el("div", {
		"data-slot": "event-calendar-resource-view",
		"data-view": "resource",
		class: () => cn("flex flex-col border-t", contained() && "min-h-0 flex-1 overflow-hidden", classNames(cal).timeGrid, props.class),
		style: { "--ec-hour-height": "4rem" }
	},
	el("div", {
		class: () => cn("flex border-b pe-(--ec-scrollbar-w,0px)", !contained() && "bg-background sticky top-(--ec-sticky-offset,0px) z-20", classNames(cal).timeGridHeader)
	},
	el("div", { class: "w-(--ec-gutter-width,4.5rem) shrink-0 border-e" }),
	el("div", { class: "grid min-w-0 flex-1", style: () => ({ gridTemplateColumns: columns() }) },
		list(() => resources().map(box), (item) => item.value.id, (item) => {
			const resource = item.value;
			const vc = cal.viewConfig();
			const custom = vc.renderResourceHeader ? vc.renderResourceHeader({ resource }) : null;

			return el("div", {
				"data-slot": "event-calendar-resource-header",
				class: cn("min-w-0 truncate border-e px-2 py-1.5 text-center font-medium last:border-e-0", classNames(cal).resourceHeader)
			}, custom !== null && custom !== undefined ? custom : resource.title);
		}))),
	showAllDay ? el("div", {
		"data-slot": "event-calendar-all-day-section",
		class: cn("flex border-b pe-(--ec-scrollbar-w,0px)", classNames(cal).allDaySection)
	}, when(shapeKey, () => {
		const current = untracked(shape);
		const vc = cal.viewConfig();

		if(vc.renderAllDaySection) {
			return vc.renderAllDaySection({ days: [current.day], segments: untracked(() => bucketOf(cal, current.day).allDay) });
		}

		return [
			allDayLabel(cal),
			el("div", { class: "grid min-w-0 flex-1", style: { gridTemplateColumns: columns() } },
				current.resources.map((resource) => resourceAllDayCell(cal, resource, current.day)))
		];
	})) : null,
	when(shapeKey, () => {
		const current = untracked(shape);
		const track = el("div", { class: "relative flex" },
			timeGutter(cal, current.day, current.startHour, current.endHour, current.interval),
			el("div", { class: "grid min-w-0 flex-1", style: { gridTemplateColumns: untracked(columns) } },
				current.resources.map((resource) => resourceColumn(cal, resource, current.day, current.startHour, current.endHour, current.interval))),
			when(() => effectiveViewSettings(cal).nowIndicator, () => nowIndicator(cal, [current.day], current.startHour, current.endHour)));

		if(!untracked(contained)) {
			return track;
		}

		const scroller = el("div", { class: "min-h-0 flex-1" }, scrollTrack(cal, track));

		wireScroll(cal, scroller, current.startHour, current.interval);

		return scroller;
	}));
};

/* ----------------------------------------------------------------- agenda view */

/**
 * The agenda: days with events, each a heading plus selectable rows.
 *
 * @param {object} cal calendar instance
 * @param {object} [props] `class`
 */
export const EventCalendarAgendaView = (cal, props = {}) => {
	const native = () => cal.viewConfig().scrollbars === "native";
	const groups = () => {
		const index = cal.internals.getIndex();
		const timeZone = tzOf(cal);

		return daysOf(cal.sel.visibleRange(), timeZone)
			.map((day) => ({ day, bucket: index.byDay.get(getDayKey(day, timeZone)) }))
			.filter((group) => group.bucket && group.bucket.allDay.length + group.bucket.timed.length > 0)
			.map((group) => Object.freeze({ key: `${group.day.getTime()}`, day: group.day, bucket: group.bucket }));
	};
	const groupsMemo = memoBy(() => [cal.internals.getIndex(), getRangeKey(cal.sel.visibleRange())], groups);

	const dayGroup = (group) => {
		const { day, bucket } = group;
		const items = bucket.allDay.concat(bucket.timed);
		const today = isTodayDay(cal, day);
		const weekday = () => fmt(cal, day, "EEEE");
		const dayDate = () => fmt(cal, day, "MMMM d, yyyy");

		return el("div", {
			"data-slot": "event-calendar-agenda-day",
			"data-today": flag(today),
			role: "group",
			"aria-label": () => `${weekday()}, ${dayDate()}, ${cal.settings().i18n.labels.events(items.length)}`
		},
		el("div", {
			"data-slot": "event-calendar-agenda-day-header",
			role: "heading",
			"aria-level": "3",
			class: cn("bg-muted/60 sticky top-0 z-10 flex items-baseline justify-between gap-4 border-b px-4 py-2", !untracked(native) && "me-2.5", classNames(cal).agendaDayHeader)
		},
		el("span", { class: cn("text-foreground font-semibold", today && "text-primary") }, weekday),
		el("span", { class: "text-muted-foreground font-medium tabular-nums" }, dayDate)),
		items.map((segment) => eventChip(cal, segment, "agenda", {
			class: cn("hover:bg-accent/40 gap-3 rounded-none border-b px-4 py-2.5 transition-colors", classNames(cal).agendaItem)
		})));
	};

	const body = when(() => groupsMemo().length === 0, () => {
		const vc = cal.viewConfig();

		return el("div", {
			"data-slot": "event-calendar-no-events",
			class: cn("flex min-h-72 flex-col items-center justify-center gap-4 py-16", classNames(cal).noEvents)
		}, vc.renderNoEvents ? vc.renderNoEvents() : [
			IconStack(CalendarIcon({ class: "size-5" })),
			el("span", { class: "text-muted-foreground text-sm" }, () => cal.settings().i18n.labels.noEvents)
		]);
	}, () => el("div", { class: "flex flex-col [&>*:last-child>*:last-child]:border-b-0" },
		list(groupsMemo, (group) => group.key, dayGroup)));

	return el("div", {
		"data-slot": "event-calendar-agenda-view",
		"data-view": "agenda",
		role: "group",
		"aria-label": () => cal.settings().i18n.functions.formatDayRange(cal.sel.visibleRange(), { locale: cal.settings().locale }),
		class: cn("flex min-h-0 flex-1 flex-col overflow-hidden border-t", classNames(cal).agendaView, props.class)
	}, untracked(native)
		? el("div", { "data-slot": "scroll-area-viewport", "data-ec-native-scroll": "", class: "h-full overflow-y-auto" }, body)
		: viewScrollArea(body));
};

/** The default component per view; swap any via `components`. */
export const DEFAULT_VIEW_COMPONENTS = {
	month: EventCalendarMonthView,
	week: EventCalendarWeekView,
	day: EventCalendarDayView,
	days: EventCalendarDaysView,
	agenda: EventCalendarAgendaView,
	resource: EventCalendarResourceView
};
