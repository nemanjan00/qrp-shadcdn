/**
 * reui/event-calendar.js — EventCalendar: month / week / day / N-days /
 * agenda / resource views over one event store, with drag to move, resize and
 * drag-to-create, recurrence (an RRULE subset), time zones and i18n.
 *
 *   const calendar = createEventCalendar({ defaultEvents, defaultView: "month" });
 *
 *   EventCalendar({ calendar, class: "h-[640px]" },
 *     EventCalendarNav(),
 *     EventCalendarContent())
 *
 *   calendar.api.addEvent(…); calendar.api.setView("week");
 *
 * State props (`events`, `view`, `date`, `dayCount`, `selection`,
 * `interactions`, `viewSettings`) follow controllable(): a plain value or
 * `default*` seeds internal state, a thunk reads (writes go to `on*Change`),
 * a `[state, "key"]` tuple binds both ways; settings props may be thunks too.
 * The options can also go straight to EventCalendar; then `apiRef` (a
 * function called with the api, or ReUI's `{ current }` box) receives the
 * imperative api (addEvent, goTo, setView…).
 * Ported from ReUI (https://reui.io/docs/components/event-calendar, MIT, Keenthemes).
 */

import { el, renderable, when, effect, untracked, state } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { addDays, format } from "date-fns";
import { parseArgs, pick, cn, uid } from "../utils/index.js";
import { Button } from "../components/button.js";
import { Calendar } from "../components/calendar.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import { Popover, PopoverTrigger, PopoverContent } from "../components/popover.js";
import {
	DropdownMenu,
	DropdownMenuTrigger,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuLabel,
	DropdownMenuItem
} from "../components/dropdown-menu.js";
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon, CalendarIcon } from "../icons/index.js";
import { createEventCalendar, readOption, OPTION_KEYS, ALL_VIEWS, BASE_VIEWS } from "./event-calendar.store.js";
import { getRangeKey, toZoned } from "./event-calendar.lib.js";
import { DEFAULT_VIEW_COMPONENTS, effectiveViewSettings, tooltipFocusFromKeyboard } from "./event-calendar.views.js";

export { createEventCalendar, ALL_VIEWS, BASE_VIEWS };
export {
	DEFAULT_EVENT_CALENDAR_I18N,
	mergeEventCalendarI18n,
	parseRRuleString,
	formatRRuleString,
	expandRecurrence,
	buildEventIndex,
	getViewDateRange,
	EventCalendarRecurrenceError
} from "./event-calendar.lib.js";
export { cancelActiveEventCalendarGestures, EVENT_CALENDAR_ACTIVATION } from "./event-calendar.dnd.js";
export {
	DEFAULT_VIEW_COMPONENTS,
	EVENT_CALENDAR_COLORS,
	EVENT_CALENDAR_FADE_TRUNCATE,
	EVENT_CALENDAR_GHOST,
	EVENT_CALENDAR_SLOT_DRAFT,
	EventCalendarMonthView,
	EventCalendarTimeGrid,
	EventCalendarWeekView,
	EventCalendarDayView,
	EventCalendarDaysView,
	EventCalendarResourceView,
	EventCalendarAgendaView
} from "./event-calendar.views.js";

/** View-layer defaults (display props and render overrides). */
export const DEFAULT_VIEW_CONFIG = {
	scrollToHour: 7,
	nowIndicator: true,
	interval: 60,
	maxEventsPerCell: "auto",
	showWeekNumbers: false,
	enableShortcuts: true,
	shortcutsScope: "focus-within",
	scrollMode: "contained",
	stickyNav: false,
	showDayAddButton: false,
	scrollbars: "custom",
	navButtonVariant: "ghost",
	navButtonSize: "sm",
	dayCountPresets: [5],
	eventTooltip: false,
	compactEventMinutes: 45,
	morePopoverAlign: "start",
	nowIndicatorInterval: 30000,
	agendaSummaryMaxDots: 6
};

const VIEW_DATA_KEYS = [
	"scrollToHour", "nowIndicator", "interval", "maxEventsPerCell", "showWeekNumbers", "enableShortcuts", "shortcutsScope",
	"scrollMode", "stickyNav", "todayClassName", "showDayAddButton", "scrollbars", "navButtonVariant", "navButtonSize",
	"offDays", "classNames", "components", "dayCountPresets", "navTooltips", "eventTooltip", "compactEventMinutes",
	"morePopoverAlign", "nowIndicatorInterval", "agendaSummaryMaxDots"
];

const VIEW_FUNCTION_KEYS = [
	"dayClassName", "renderEvent", "renderAgendaEvent", "renderEventTooltip", "renderDragPreview", "renderMonthCell",
	"renderDayColumnBackground", "renderDayHeader", "renderTimeGutterSlot", "renderAllDaySection", "renderMoreIndicator",
	"renderMoreContent", "renderNowIndicator", "renderNoEvents", "renderAgendaEventDetails", "renderResourceHeader",
	"renderAgendaDayHeader", "renderAgendaDaySummary"
];

const VIEW_CONFIG_KEYS = VIEW_DATA_KEYS.concat(VIEW_FUNCTION_KEYS);

/** The calendar instance its parts read (found through the DOM, portals included). */
export const EventCalendarContext = createContext(null);

/** Resolved view config over props whose data values may be thunks. */
const viewConfigOf = (props) => {
	let last = null;
	let cache = null;

	return () => {
		const raw = VIEW_CONFIG_KEYS.map((key) => readOption(props, key, VIEW_DATA_KEYS));

		if(!last || raw.some((value, i) => value !== last[i])) {
			last = raw;
			cache = Object.assign({}, DEFAULT_VIEW_CONFIG, Object.fromEntries(VIEW_CONFIG_KEYS.map((key, i) => [key, raw[i]]).filter(([, value]) => value !== undefined)));
		}

		return cache;
	};
};

/**
 * A child that renders `build(instance)` once the calendar above it is known:
 * parts are built before their EventCalendar root, so they wait for it.
 */
const withCalendar = (build) => ({
	[renderable]: (parent) => when(() => EventCalendarContext.read(parent), build)[renderable](parent)
});

const calendarClass = (node, compute) => EventCalendarContext.watch(node, (cal) => {
	node.className = cal ? compute(cal) : compute(null);
});

/**
 * Root provider + container:
 * `EventCalendar(props, EventCalendarNav(), EventCalendarToolbar(…), EventCalendarContent())`.
 *
 * @param {object} [props] state/settings options, view config, el props
 * @param {object} [props.calendar] adopt a `createEventCalendar()` instance
 * @param {Function|{ current: object|null }} [props.apiRef] called with (or
 *   `.current` set to) the imperative api
 */
export const EventCalendar = (...args) => {
	const { props, children } = parseArgs(args);
	const viewKeys = VIEW_CONFIG_KEYS;
	const [own, rest] = pick(props, ["class", "calendar", "apiRef"].concat(OPTION_KEYS, viewKeys));
	const instance = own.calendar || createEventCalendar(own);

	instance.viewConfig = viewConfigOf(own);

	if(typeof own.apiRef === "function") {
		own.apiRef(instance.api);
	} else if(own.apiRef) {
		own.apiRef.current = instance.api;
	}

	const lastRange = { key: null };

	effect(() => {
		const view = instance.sel.view();
		const visibleRange = instance.sel.visibleRange();
		const settings = instance.settings();
		const key = `${view}:${getRangeKey(visibleRange)}:${settings.timeZone}`;

		if(key === lastRange.key || !settings.onRangeChange) {
			lastRange.key = key;
			return;
		}

		lastRange.key = key;
		untracked(() => settings.onRangeChange({
			range: visibleRange,
			activeRange: instance.sel.activeRange(),
			view,
			date: instance.sel.date(),
			timeZone: settings.timeZone
		}));
	});

	const root = el("div", Object.assign({ "data-slot": "event-calendar" }, rest, {
		class: cn("flex min-h-0 min-w-0 flex-col text-xs", own.class)
	}), ...children, el("div", { "data-slot": "event-calendar-announcer", "aria-live": "polite", class: "sr-only" }));

	instance.internals.setRootEl(root);

	return EventCalendarContext.provide(root, instance);
};

/** The view switchboard: renders the active view (swap views via `components`). */
export const EventCalendarContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "components"]);
	const node = el("div", Object.assign({ "data-slot": "event-calendar-content" }, rest),
		// Chips are built once, so turning their tooltips on or off rebuilds the view.
		...(children.length ? children : [withCalendar((cal) => when(() => `${cal.sel.view()}|${cal.viewConfig().eventTooltip ? "tooltip" : ""}`, () => {
			const view = untracked(cal.sel.view);
			const resolved = Object.assign({}, DEFAULT_VIEW_COMPONENTS, cal.viewConfig().components, own.components);
			const View = resolved[view] || DEFAULT_VIEW_COMPONENTS[view];

			return View(cal);
		}))]));

	EventCalendarContext.watch(node, (cal) => {
		if(cal) {
			node.setAttribute("data-view", cal.sel.view());

			if(cal.sel.loading()) {
				node.setAttribute("data-loading", "true");
			} else {
				node.removeAttribute("data-loading");
			}
		}
	});

	return calendarClass(node, (cal) => cn(
		"relative flex min-h-0 min-w-0 flex-1 flex-col",
		"data-loading:pointer-events-none data-loading:opacity-60",
		cal && (cal.viewConfig().classNames || {}).content,
		own.class
	));
};

/** Free slot for consumer toolbar buttons; pure layout shell. */
export const EventCalendarToolbar = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const node = el("div", Object.assign({ "data-slot": "event-calendar-toolbar" }, rest), ...children);

	return calendarClass(node, (cal) => cn("flex items-center gap-2", cal && (cal.viewConfig().classNames || {}).toolbar, own.class));
};

/* ------------------------------------------------------------------------ nav */

const navButtonProps = (cal) => {
	const vc = cal.viewConfig();

	return {
		variant: vc.navButtonVariant,
		size: vc.navButtonSize,
		iconSize: vc.navButtonSize === "sm" ? "icon-sm" : "icon",
		className: (vc.classNames || {}).navButton
	};
};

const navTooltipConfig = (cal) => {
	const vc = cal.viewConfig();
	const config = vc.navTooltips === false || !vc.navTooltips ? {} : vc.navTooltips;

	return {
		disabled: vc.navTooltips === false,
		side: config.side || "top",
		delay: config.delay !== undefined ? config.delay : 600,
		className: (vc.classNames || {}).navTooltip
	};
};

/** Hover/focus tooltip around a nav button (bare button when disabled). */
const navTooltip = (cal, content, button) => {
	const tooltips = navTooltipConfig(cal);

	if(tooltips.disabled || content === null || content === undefined) {
		return button;
	}

	return nodesOf(Tooltip({ delayDuration: tooltips.delay },
		TooltipTrigger(tooltipFocusFromKeyboard(button)),
		TooltipContent({ side: tooltips.side, class: tooltips.className }, content)));
};

/** A popup root returns a fragment; hand its nodes over as an array (a fragment empties on insert). */
const nodesOf = (node) => (node instanceof DocumentFragment ? [...node.childNodes] : node);

const isTodayInRange = (cal) => {
	const now = new Date();
	const range = cal.sel.activeRange();

	return now >= range.start && now < range.end;
};

const navTitle = (cal) => cal.settings().i18n.functions.formatTitle(cal.sel.view(), {
	date: toZoned(cal.sel.date(), cal.settings().timeZone),
	activeRange: cal.sel.activeRange(),
	visibleRange: cal.sel.visibleRange(),
	locale: cal.settings().locale
});

const navPart = (build) => (...args) => {
	const { props, children } = parseArgs(args);

	return withCalendar((cal) => build(cal, props, children));
};

/** "Today" button (tooltip: today's date). */
export const EventCalendarNavToday = navPart((cal, props, children) => {
	const [own, rest] = pick(props, ["class", "tooltip"]);
	const nav = navButtonProps(cal);
	const button = Button(Object.assign({
		id: uid("ec-today"),
		variant: nav.variant,
		size: nav.size,
		"data-slot": "event-calendar-nav-today",
		"data-active": () => (isTodayInRange(cal) ? "true" : null),
		class: cn(nav.className, own.class),
		onclick: () => cal.api.today()
	}, rest), ...(children.length ? children : [() => cal.settings().i18n.labels.today]));
	const tooltip = own.tooltip !== undefined
		? own.tooltip
		: () => format(toZoned(new Date(), cal.settings().timeZone), cal.settings().i18n.formats.dayTitle, { locale: cal.settings().locale });

	return navTooltip(cal, tooltip, button);
});

const stepButton = (direction) => navPart((cal, props, children) => {
	const [own, rest] = pick(props, ["class", "tooltip"]);
	const nav = navButtonProps(cal);
	const labelKey = direction < 0 ? "previous" : "next";
	const label = () => cal.settings().i18n.labels[labelKey];
	const button = Button(Object.assign({
		id: uid(`ec-${labelKey}`),
		variant: nav.variant,
		size: nav.iconSize,
		"data-slot": direction < 0 ? "event-calendar-nav-prev" : "event-calendar-nav-next",
		"aria-label": label,
		class: cn(nav.className, own.class),
		onclick: () => (direction < 0 ? cal.api.prev() : cal.api.next())
	}, rest), ...(children.length ? children : [direction < 0 ? ChevronLeftIcon({ class: "size-4" }) : ChevronRightIcon({ class: "size-4" })]));

	return navTooltip(cal, own.tooltip !== undefined ? own.tooltip : label, button);
});

export const EventCalendarNavPrev = stepButton(-1);
export const EventCalendarNavNext = stepButton(1);

/** The period title (`format({ title })` customizes it). */
export const EventCalendarTitle = navPart((cal, props) => {
	const [own, rest] = pick(props, ["class", "format"]);

	return el("div", Object.assign({
		"data-slot": "event-calendar-title",
		"aria-live": "polite"
	}, rest, {
		class: cn("min-w-0 truncate text-sm font-semibold", (cal.viewConfig().classNames || {}).title, own.class)
	}), () => (own.format ? own.format({ title: navTitle(cal) }) : navTitle(cal)));
});

const viewShortcut = (cal, text) => el("kbd", {
	"data-slot": "event-calendar-view-shortcut",
	class: cn("text-muted-foreground ms-auto inline-flex size-5 shrink-0 items-center justify-center rounded-sm border font-sans text-xs", (cal.viewConfig().classNames || {}).viewShortcut)
}, text);

/** The view menu (Month / Week / Day / N days / Agenda / Time Grid). */
export const EventCalendarViewSwitcher = navPart((cal, props, children) => {
	const [own, rest] = pick(props, ["class", "tooltip"]);
	const nav = navButtonProps(cal);
	const vc = cal.viewConfig();
	const labels = () => cal.settings().i18n.labels;
	const viewNames = () => cal.settings().i18n.viewNames;
	const viewLabel = (v) => (v === "days" ? viewNames().days(cal.sel.dayCount()) : viewNames()[v]);
	const item = (v, count) => DropdownMenuItem({
		"data-active": () => {
			const active = count === undefined ? cal.sel.view() === v : cal.sel.view() === "days" && cal.sel.dayCount() === count;

			return active ? "true" : null;
		},
		onSelect: () => cal.api.setView(v, count === undefined ? undefined : { dayCount: count })
	}, count === undefined ? () => viewLabel(v) : () => viewNames().days(count),
	vc.enableShortcuts ? viewShortcut(cal, count === undefined ? () => labels().viewShortcuts[v] : String(count)) : null);
	const trigger = Button(Object.assign({
		id: uid("ec-view"),
		variant: nav.variant,
		size: nav.size,
		"data-slot": "event-calendar-view-switcher",
		"aria-label": () => labels().selectView,
		class: cn("gap-1", nav.className, own.class)
	}, rest), ...(children.length ? children : [() => viewLabel(cal.sel.view()), ChevronDownIcon({ class: "size-4 opacity-60" })]));

	// The popup is labelled by its trigger (Radix); the label sits inside the
	// group so it stays next to its items.
	const content = DropdownMenuContent({ align: "start", "aria-labelledby": trigger.id, class: cn("min-w-44", (vc.classNames || {}).viewSwitcherContent) },
		DropdownMenuGroup(
			DropdownMenuLabel({ class: cn("text-muted-foreground font-normal", (vc.classNames || {}).viewSwitcherLabel) }, () => labels().selectView),
			...cal.settings().views.flatMap((v) => (v === "days" ? vc.dayCountPresets.map((count) => item("days", count)) : [item(v)]))));
	const menu = DropdownMenu(DropdownMenuTrigger(trigger), content);

	return nodesOf(menu);
});

const RANGE_VIEWS = ["week", "days", "agenda"];

/** Optional go-to-date picker (Calendar in a popover), range-aware per view. */
export const EventCalendarDatePicker = navPart((cal, props, children) => {
	const [own, rest] = pick(props, ["class", "tooltip", "mode"]);
	const nav = navButtonProps(cal);
	const vc = cal.viewConfig();
	const resolved = () => {
		const mode = own.mode || "auto";

		if(mode !== "auto") {
			return mode;
		}

		return RANGE_VIEWS.includes(cal.sel.view()) ? "range" : "single";
	};
	const zoned = () => toZoned(cal.sel.date(), cal.settings().timeZone);
	const ui = state({ open: false });
	const pick0 = (next) => {
		if(next) {
			cal.api.goTo(next);
			ui.open = false;
		}
	};
	const trigger = Button(Object.assign({
		variant: nav.variant,
		size: nav.iconSize,
		"data-slot": "event-calendar-date-picker",
		"data-mode": resolved,
		"aria-label": () => cal.settings().i18n.labels.goToDate,
		class: cn(nav.className, own.class)
	}, rest), ...(children.length ? children : [CalendarIcon({ class: "size-4" })]));
	const content = PopoverContent({ align: "start", class: cn("w-auto p-0!", (vc.classNames || {}).datePickerContent) },
		when(resolved, (mode) => {
			const s = cal.settings();

			if(mode === "range") {
				const range = cal.sel.activeRange();

				return Calendar({
					mode: "range",
					selected: () => ({ from: toZoned(cal.sel.activeRange().start, s.timeZone), to: toZoned(addDays(cal.sel.activeRange().end, -1), s.timeZone) }),
					defaultMonth: toZoned(range.start, s.timeZone),
					onSelect: (_, day) => pick0(day),
					locale: s.locale,
					weekStartsOn: s.weekStartsOn
				});
			}

			return Calendar({ mode: "single", selected: zoned, defaultMonth: untracked(zoned), onSelect: (value) => pick0(value), locale: s.locale, weekStartsOn: s.weekStartsOn });
		}));
	const popover = nodesOf(Popover({ open: [ui, "open"] }, PopoverTrigger(trigger), content));

	return popover;
});

/**
 * Default composed nav: Today, view switcher, prev/next, title. Pass children
 * to use it as a layout shell instead.
 *
 * @param {object} [props]
 * @param {boolean} [props.showViewSwitcher] default true
 */
export const EventCalendarNav = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "showViewSwitcher"]);
	// Spread, not an array: a renderable inside an array renders into a
	// throwaway fragment and could not find the calendar above it.
	const parts = children.length ? children : [
		EventCalendarNavToday(),
		own.showViewSwitcher === false ? null : EventCalendarViewSwitcher(),
		el("div", { class: "flex items-center" }, EventCalendarNavPrev(), EventCalendarNavNext()),
		EventCalendarTitle({ class: "ms-3" }),
		el("div", { class: "grow" })
	];
	const node = el("div", Object.assign({ "data-slot": "event-calendar-nav" }, rest), ...parts);

	return calendarClass(node, (cal) => cn(
		"flex min-w-0 flex-wrap items-center gap-1 px-2 py-2",
		cal && cal.viewConfig().stickyNav && "bg-background sticky top-0 z-30",
		cal && (cal.viewConfig().classNames || {}).nav,
		own.class
	));
};

/** The resolved view settings (weekends, week numbers, now line, off days). */
export const eventCalendarViewSettings = (cal) => effectiveViewSettings(cal);
