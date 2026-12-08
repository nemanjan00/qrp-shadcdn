/**
 * reui/gantt.core.js — the Gantt engine shared by its parts: state, settings,
 * api, the context, and small reactive helpers. Gantt: a resource tree beside a zoomable, infinitely
 * scrolling timeline, with draggable/resizable bars, summary rollups,
 * baselines, dependency arrows, off days and time zones.
 *
 *   Gantt({ defaultEvents, resources, defaultScale: "month", treePanel: { width: 240 } },
 *     GanttNav(), GanttView())
 *
 * The root owns the state (events, scale, anchor date, selection,
 * interactions; each controlled through a value/thunk + `on*Change`, or
 * uncontrolled through `default*`) and hands it to its parts through a qrp
 * context. Every other option is a value or a thunk; callbacks (`on*`,
 * `can*`, `render*`, `get*`) are plain functions. `setApi(api)` (as
 * Carousel's) receives the imperative api.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { el, state, derive, effect, untracked, when, renderable, raw } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { read, controllable } from "../utils/index.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import { mergeGanttI18n } from "./gantt.i18n.js";
import { buildEventIndex, defaultEventOrder, eventsOverlap, findResource, getGanttDateRange, getRangeKey, stepGanttDate, toZoned } from "./gantt.lib.js";


const DEFAULT_INTERACTIONS = Object.freeze({ drag: true, resize: true, selectSlot: true });

/** Infinite-scroll growth cap, in whole periods per side. */
const MAX_RANGE_WINDOW = 12;

export const DEFAULT_SCHEDULE_MODE = "multiple";
export const DEFAULT_ROW_ALIGN = "start";

/** A node's cardinality: its own override wins over the view-level default. */
export const resolveScheduleMode = (node, scheduleMode) => (node && node.scheduleMode) || scheduleMode || DEFAULT_SCHEDULE_MODE;

const EMPTY_SELECTION = Object.freeze({ eventKeys: Object.freeze([]), slot: null });

export const DEFAULT_VIEW_CONFIG = Object.freeze({
	nowIndicator: true,
	interval: 60,
	scrollbars: "custom",
	displayScheduleHint: false,
	initialCenter: "now",
	displayCreateTaskHint: false,
	dragCreate: false,
	zoomControl: true,
	wheelZoom: true,
	navButtonVariant: "ghost",
	navButtonSize: "sm",
	timelineLines: "vertical",
	barLabel: "inside",
	offscreenIndicators: true,
	infiniteScroll: true,
	stickyNav: false,
	rowCheckboxes: true,
	parentScheduling: false,
	summaryBars: true,
	baselineBars: true,
	dependencyLines: true,
	scheduleMode: "multiple",
	rowAlign: "start"
});

export const OPTION_KEYS = ["events", "defaultEvents", "scale", "defaultScale", "date", "defaultDate", "selection", "defaultSelection",
	"interactions", "defaultInteractions", "loading", "timeZone", "locale", "weekStartsOn", "slotDuration", "snapDuration", "i18n",
	"rangeBounds", "activation", "maxRangeWindow", "resources", "overlap", "enforceCanDrop", "getEventPriority", "eventOrder",
	"getOccurrences", "onEventClick", "onEventDoubleClick", "onEventUpdate", "canDropEvent", "onSlotClick", "onSelectSlot",
	"canSelectSlot", "onCreateTask", "canCreateTask", "onResourceClick", "onResourceDoubleClick", "onRangeChange", "onScaleChange",
	"onDateChange", "onSelectionChange", "onInteractionsChange", "onEventsChange", "onResourceReorder", "onResourceReorderReject",
	"canReorderResource"];

export const VIEW_CONFIG_KEYS = ["nowIndicator", "interval", "scrollbars", "displayScheduleHint", "initialCenter", "displayCreateTaskHint",
	"dragCreate", "zoomControl", "wheelZoom", "navButtonVariant", "navButtonSize", "offDays", "columns", "columnsMenu", "treePanel",
	"metrics", "timelineLines", "barLabel", "offscreenIndicators", "infiniteScroll", "zoomRange", "stickyNav", "rowCheckboxes",
	"selectedRows", "defaultSelectedRows", "onSelectedRowsChange", "collapsedGroups", "defaultCollapsedGroups", "onCollapsedGroupsChange", "zoom",
	"defaultZoom", "onZoomChange", "parentScheduling", "summaryBars", "baselineBars", "dependencyLines", "scheduleMode", "rowAlign",
	"classNames", "renderEvent", "renderEventMenu", "renderResourceLabel", "renderResourceMenu", "renderNoResources",
	"renderDragPreview", "renderResizeIndicator", "renderScheduleHint", "renderSummary", "renderBaseline", "renderRowBaseline",
	"getSummaryProgress"];

/** A `[state, "key"]` two-way binding (the house controlled form). */
const isBinding = (value) => Array.isArray(value) && value.length === 2 && typeof value[1] === "string" &&
	value[0] !== null && typeof value[0] === "object";

/**
 * Reads an option the way `controllable()` accepts it: a plain value, a
 * thunk, or a `[state, "key"]` binding.
 *
 * @param {*} source
 * @returns {*}
 */
export const readSource = (source) => (isBinding(source) ? raw(source[0][source[1]]) : read(source));

/**
 * One controlled field of an option bag through controllable(): `bag[key]`
 * (plain value seeds, thunk drives, `[state, "key"]` binds), else
 * `bag[default<Key>]`, reported to `bag[callbackKey]`. Shallow, so Dates and
 * event arrays stay unproxied.
 *
 * @param {object} bag option props
 * @param {string} key
 * @param {*} fallback
 * @param {string} callbackKey e.g. "onScaleChange"
 * @returns {{ get: Function, set: Function, driven: boolean }}
 */
export const ganttField = (bag, key, fallback, callbackKey) => {
	const defaultKey = `default${key.charAt(0).toUpperCase()}${key.slice(1)}`;
	const source = bag[key] !== undefined ? bag[key] : bag[defaultKey];
	const field = controllable(source, fallback, (next) => {
		if(bag[callbackKey]) {
			bag[callbackKey](next);
		}
	}, { shallow: true });

	// A thunk is driven from outside: its writes only reach the callback.
	return Object.assign(field, { driven: typeof bag[key] === "function" });
};

/** Callback props are plain functions; every other prop may be a thunk. */
export const isCallbackKey = (key) => /^(on|can|render|get)[A-Z]/.test(key) || key === "eventOrder";

/**
 * Resolve the "one-line" rule for the three timeline-line shorthands and the
 * per-axis object form.
 *
 * @param {object|"vertical"|"both"|"none"|undefined} value
 * @returns {{vertical: "solid"|"dashed"|null, horizontal: "solid"|"dashed"|null}}
 */
export const resolveTimelineLines = (value) => {
	if(value === "none") {
		return { vertical: null, horizontal: null };
	}

	if(value === "vertical") {
		return { vertical: "solid", horizontal: null };
	}

	if(value === "both" || value === undefined) {
		return { vertical: "solid", horizontal: "solid" };
	}

	const stroke = (line) => {
		if(line === false) {
			return null;
		}

		return line === true || line === undefined ? "solid" : line;
	};

	return { vertical: stroke(value.vertical), horizontal: stroke(value.horizontal) };
};

/** A frozen box keeps an object out of qrp's deep proxying. */
export const box = (value) => Object.freeze({ v: value });

/**
 * A derived value with an equality gate: when `equals(prev, next)` the old
 * value is kept, so readers do not re-run.
 *
 * @param {Function} fn
 * @param {Function} [equals]
 * @returns {Function} getter
 */
export const memo = (fn, equals) => {
	const last = { has: false, v: undefined };
	const derived = derive(() => {
		const next = fn();

		if(last.has && (Object.is(last.v, next) || (equals && equals(last.v, next)))) {
			return last.box;
		}

		last.has = true;
		last.v = next;
		last.box = box(next);

		return last.box;
	});

	return () => derived.value.v;
};

const i18nCache = new WeakMap();

const mergedI18n = (overrides) => {
	if(!overrides) {
		return mergeGanttI18n(undefined);
	}

	if(!i18nCache.has(overrides)) {
		i18nCache.set(overrides, mergeGanttI18n(overrides));
	}

	return i18nCache.get(overrides);
};

const warned = new Set();
export const warnOnce = (key, message) => {
	if(!warned.has(key)) {
		warned.add(key);
		console.warn(`[gantt] ${message}`);
	}
};

/**
 * The headless engine: state, settings, api. `props` is the option bag
 * (values or thunks; callbacks as functions).
 *
 * @param {object} props
 * @returns {object} GanttInstance
 */
export const createGanttState = (props = {}) => {
	const value = (key) => (isCallbackKey(key) ? props[key] : readSource(props[key]));
	const fields = {
		scale: ganttField(props, "scale", "day", "onScaleChange"),
		date: ganttField(props, "date", new Date(), "onDateChange"),
		events: ganttField(props, "events", [], "onEventsChange"),
		selection: ganttField(props, "selection", EMPTY_SELECTION, "onSelectionChange"),
		interactions: ganttField(props, "interactions", {}, "onInteractionsChange")
	};
	const interactionsCache = { input: undefined, merged: null };
	const mergedInteractions = (input) => {
		if(!interactionsCache.merged || interactionsCache.input !== input) {
			interactionsCache.input = input;
			interactionsCache.merged = Object.assign({}, DEFAULT_INTERACTIONS, input);
		}

		return interactionsCache.merged;
	};
	const internal = state({
		drag: box(null),
		slotDraft: box(null),
		before: 0,
		after: 0,
		viewportCenter: null,
		settingsVersion: 0
	});
	const flags = { lastAnchorChangeWasSlide: false, lastEmittedRangeKey: null };

	const settings = () => {
		const locale = value("locale");
		const getEventPriority = value("getEventPriority") || ((event) => event.priority || 0);
		const eventOrder = value("eventOrder") || ((a, b) => getEventPriority(b.event) - getEventPriority(a.event) || defaultEventOrder(a, b));
		const weekStartsOn = value("weekStartsOn");
		const callbacks = OPTION_KEYS.filter(isCallbackKey).reduce((acc, key) => Object.assign(acc, { [key]: props[key] }), {});

		return Object.assign(callbacks, {
			timeZone: value("timeZone") || Intl.DateTimeFormat().resolvedOptions().timeZone,
			locale,
			weekStartsOn: weekStartsOn !== undefined ? weekStartsOn : ((locale && locale.options && locale.options.weekStartsOn) || 0),
			slotDuration: value("slotDuration") || 30,
			snapDuration: value("snapDuration") || 15,
			i18n: mergedI18n(value("i18n")),
			rangeBounds: value("rangeBounds"),
			activation: value("activation"),
			maxRangeWindow: value("maxRangeWindow"),
			resources: value("resources") || [],
			overlap: value("overlap") || "allow",
			enforceCanDrop: value("enforceCanDrop"),
			getEventPriority,
			eventOrder,
			getOccurrences: value("getOccurrences")
		});
	};

	const computeState = () => {
		const resolved = settings();
		const scale = fields.scale.get() || "day";
		const date = fields.date.get() || new Date();
		const rangeOpts = { timeZone: resolved.timeZone, weekStartsOn: resolved.weekStartsOn };
		const base = getGanttDateRange(scale, date, rangeOpts);
		const before = internal.before;
		const after = internal.after;
		const step = (from, count, direction) => Array.from({ length: count }).reduce((acc) => stepGanttDate(scale, acc, direction, rangeOpts), from);
		const visibleRange = before > 0 || after > 0
			? {
				start: getGanttDateRange(scale, step(date, before, -1), rangeOpts).visibleRange.start,
				end: getGanttDateRange(scale, step(date, after, 1), rangeOpts).visibleRange.end
			}
			: base.visibleRange;
		const loading = value("loading");

		return {
			scale,
			date,
			visibleRange,
			activeRange: base.activeRange,
			events: fields.events.get() || [],
			selection: fields.selection.get() || EMPTY_SELECTION,
			interactions: mergedInteractions(fields.interactions.get()),
			loading: loading === undefined ? false : loading,
			drag: internal.drag.v,
			slotDraft: internal.slotDraft.v,
			viewportCenter: internal.viewportCenter
		};
	};

	const getState = memo(computeState);
	const currentSettings = memo(settings);

	const emitRangeIfChanged = () => untracked(() => {
		const resolved = currentSettings();

		if(!resolved.onRangeChange) {
			return;
		}

		const current = getState();
		const key = `${current.scale}:${getRangeKey(current.visibleRange)}:${resolved.timeZone}`;

		if(key === flags.lastEmittedRangeKey) {
			return;
		}

		flags.lastEmittedRangeKey = key;
		resolved.onRangeChange({
			range: current.visibleRange,
			activeRange: current.activeRange,
			scale: current.scale,
			date: current.date,
			timeZone: resolved.timeZone
		});
	});

	const setField = (key, next) => untracked(() => {
		if(key === "date" || key === "scale") {
			const current = getState()[key];
			const same = key === "date" ? current.getTime() === next.getTime() : current === next;

			if(same) {
				return;
			}

			// navigating re-anchors the axis: drop the infinite-scroll growth
			internal.before = 0;
			internal.after = 0;
			internal.viewportCenter = null;
			flags.lastAnchorChangeWasSlide = false;
		}

		fields[key].set(next);
		emitRangeIfChanged();
	});

	const applyProposedUpdate = (update, extra) => untracked(() => {
		const resolved = currentSettings();
		const result = resolved.onEventUpdate ? resolved.onEventUpdate(update) : undefined;

		if(result === false) {
			return null;
		}

		const adjusted = result && typeof result === "object" ? result : {};
		const timing = {
			start: adjusted.start || update.start,
			end: adjusted.end || update.end,
			allDay: adjusted.allDay === undefined ? update.allDay : adjusted.allDay
		};
		const patch = Object.assign({}, extra, timing, update.resourceId !== undefined ? { resourceId: update.resourceId } : {});
		const nextEvents = getState().events.map((event) => (event.id === update.event.id ? Object.assign({}, event, patch) : event));

		setField("events", nextEvents);

		return timing;
	});

	const indexOf = memo(() => {
		const current = getState();
		const resolved = currentSettings();

		return buildEventIndex(current.events, current.visibleRange, {
			timeZone: resolved.timeZone,
			eventOrder: resolved.eventOrder,
			getOccurrences: resolved.getOccurrences
		});
	});

	const clampToBounds = (date) => {
		const bounds = currentSettings().rangeBounds;

		if(!bounds) {
			return date;
		}

		if(bounds.min && date.getTime() < bounds.min.getTime()) {
			return bounds.min;
		}

		if(bounds.max && date.getTime() > bounds.max.getTime()) {
			return bounds.max;
		}

		return date;
	};

	const step = (direction) => untracked(() => {
		const current = getState();

		setField("date", clampToBounds(stepGanttDate(current.scale, current.date, direction, { timeZone: currentSettings().timeZone })));
	});

	const api = {
		next: () => step(1),
		prev: () => step(-1),
		today: () => setField("date", clampToBounds(new Date())),
		goTo: (date) => setField("date", clampToBounds(date)),
		setScale: (scale) => setField("scale", scale),
		getEvents: () => untracked(() => getState().events),
		getEvent: (id) => untracked(() => getState().events.find((event) => event.id === id)),
		setEvents: (events) => setField("events", events),
		addEvent: (event) => setField("events", untracked(() => getState().events).concat([event])),
		updateEvent: (id, patch) => untracked(() => {
			const event = api.getEvent(id);

			if(!event) {
				return;
			}

			const merged = Object.assign({}, event, patch);
			const timingChanged = patch.start !== undefined || patch.end !== undefined || patch.allDay !== undefined;

			if(timingChanged && currentSettings().onEventUpdate) {
				const rest = Object.assign({}, patch);

				delete rest.start;
				delete rest.end;
				delete rest.allDay;
				applyProposedUpdate({
					event: merged,
					occurrence: null,
					start: merged.start,
					end: merged.end,
					allDay: merged.allDay || false,
					source: "api"
				}, Object.keys(rest).length > 0 ? rest : undefined);

				return;
			}

			setField("events", getState().events.map((e) => (e.id === id ? merged : e)));
		}),
		removeEvent: (id) => setField("events", untracked(() => getState().events).filter((event) => event.id !== id)),
		getOccurrences: (range) => untracked(() => {
			if(!range) {
				return indexOf().occurrences;
			}

			const current = getState();
			const within = range.start >= current.visibleRange.start && range.end <= current.visibleRange.end;

			if(within) {
				return indexOf().occurrences.filter((occ) => eventsOverlap(occ, range));
			}

			const resolved = currentSettings();

			return buildEventIndex(current.events, range, {
				timeZone: resolved.timeZone,
				eventOrder: resolved.eventOrder,
				getOccurrences: resolved.getOccurrences
			}).occurrences;
		}),
		findOverlapping: (candidate) => api.getOccurrences({ start: candidate.start, end: candidate.end })
			.filter((occ) => occ.eventId !== candidate.excludeEventId),
		select: (partial) => {
			const current = untracked(() => getState().selection);

			setField("selection", {
				eventKeys: partial.eventKeys || current.eventKeys,
				slot: partial.slot !== undefined ? partial.slot : current.slot
			});
		},
		selectEvent: (key, opts) => {
			const current = untracked(() => getState().selection);
			const additive = opts && opts.additive;
			const toggled = current.eventKeys.includes(key) ? current.eventKeys.filter((k) => k !== key) : current.eventKeys.concat([key]);

			setField("selection", Object.assign({}, current, { eventKeys: additive ? toggled : [key] }));
		},
		clearSelection: () => setField("selection", EMPTY_SELECTION),
		setInteractions: (patch) => setField("interactions", Object.assign({}, untracked(() => getState().interactions), patch)),
		getVisibleRange: () => untracked(() => getState().visibleRange),
		getActiveRange: () => untracked(() => getState().activeRange),
		toZoned: (date) => toZoned(date, untracked(() => currentSettings().timeZone))
	};

	const internals = {
		getIndex: () => indexOf(),
		setDrag: (drag) => {
			internal.drag = box(drag);
		},
		setSlotDraft: (draft) => {
			internal.slotDraft = box(draft);
		},
		setViewportCenter: (date) => {
			const prev = internal.viewportCenter;

			if((prev && prev.getTime()) === (date && date.getTime())) {
				return;
			}

			internal.viewportCenter = date;
		},
		applyProposedUpdate,
		getSettingsVersion: () => internal.settingsVersion,
		extendRange: (direction) => untracked(() => {
			const current = getState();
			const resolved = currentSettings();
			const bounds = resolved.rangeBounds;

			if(direction === "before" && bounds && bounds.min && current.visibleRange.start.getTime() <= bounds.min.getTime()) {
				return false;
			}

			if(direction === "after" && bounds && bounds.max && current.visibleRange.end.getTime() >= bounds.max.getTime()) {
				return false;
			}

			const cap = Math.max(1, resolved.maxRangeWindow || MAX_RANGE_WINDOW);
			const grow = direction === "before" ? internal.before < cap : internal.after < cap;

			if(grow) {
				internal[direction] += 1;
				emitRangeIfChanged();

				return true;
			}

			// at capacity: slide the anchor one period instead
			const next = stepGanttDate(current.scale, current.date, direction === "before" ? -1 : 1, { timeZone: resolved.timeZone });

			if(fields.date.driven) {
				fields.date.set(next);

				return false;
			}

			fields.date.set(next);
			flags.lastAnchorChangeWasSlide = true;
			emitRangeIfChanged();

			return true;
		}),
		didAnchorSlide: () => flags.lastAnchorChangeWasSlide
	};

	return {
		getState,
		settings: currentSettings,
		api,
		internals,
		emitRangeIfChanged
	};
};

/** The gantt instance a part belongs to (provided by the Gantt root). */
export const GanttContext = createContext(null);

/**
 * Build a part's content once the Gantt root above it is known. Parts are
 * built before their parent (qrp children first), so the content renders on
 * the provider's arrival; `build(gantt)` runs untracked in its own branch.
 *
 * @param {Function} make (contentMarker, slot) => host element
 * @param {Function} build (gantt) => Renderable
 * @returns {HTMLElement}
 */
export const ganttPart = (make, build) => {
	const slot = state({ current: null });
	const host = make(when(() => slot.current, (current) => build(current.v)), () => (slot.current ? slot.current.v : null));

	GanttContext.watch(host, (gantt) => {
		if(gantt && (!slot.current || slot.current.v !== gantt)) {
			slot.current = box(gantt);
		}
	});

	return host;
};

/**
 * A reactive child that can sit inside an array or come back from a `when()`
 * branch (where a bare thunk would be stringified): `fn()` may return text,
 * nodes or any renderable, re-rendered in place on change.
 *
 * @param {Function} fn
 * @returns {object} renderable
 */
export const dynamic = (fn) => ({
	[renderable]: (parent) => {
		const end = document.createComment("gantt-dynamic");
		const current = { nodes: [] };

		parent.appendChild(end);
		effect(() => {
			const value = fn();
			const host = el("div", {}, value === undefined || value === null || value === false ? [] : value);
			const nodes = Array.from(host.childNodes);

			current.nodes.forEach((node) => node.remove());
			nodes.forEach((node) => (end.parentNode ? end.parentNode.insertBefore(node, end) : null));
			current.nodes = nodes;
		});
	}
});

/**
 * A host-less part: a renderable that builds `build(gantt)` in place once the
 * Gantt root above its insertion point is known.
 *
 * @param {Function} build (gantt) => Renderable
 * @returns {object} renderable
 */
export const ganttLazy = (build) => {
	const slot = state({ current: null });
	// A part may build an overlay root that renders as a DocumentFragment;
	// when() would keep the (emptied) fragment as its node and fail to remove
	// it on dispose, so hand it the fragment's children instead.
	const marker = when(() => slot.current, (current) => {
		const out = build(current.v);

		return out instanceof DocumentFragment ? Array.from(out.childNodes) : out;
	});

	return {
		[renderable]: (parent) => {
			const anchor = document.createComment("gantt");

			parent.appendChild(anchor);
			marker[renderable](parent);
			GanttContext.watch(anchor, (gantt) => {
				if(gantt && (!slot.current || slot.current.v !== gantt)) {
					slot.current = box(gantt);
				}
			});
		}
	};
};

/**
 * Everything a consumer needs to manage one node's schedules.
 *
 * @param {object} gantt the instance (from GanttContext)
 * @param {string} nodeId
 * @returns {{node: object|null, scheduleMode: string, schedules: object[], conflicts: Array}}
 */
export const getGanttNodeSchedules = (gantt, nodeId) => {
	const resolved = gantt.settings();
	const node = findResource(resolved.resources, nodeId);
	const schedules = gantt.api.getOccurrences().filter((occurrence) => occurrence.event.resourceId === nodeId);
	const conflicts = schedules.flatMap((a, i) => schedules.slice(i + 1).filter((b) => eventsOverlap(a, b)).map((b) => [a, b]));

	return {
		node,
		scheduleMode: resolveScheduleMode(node, gantt.viewConfig().scheduleMode),
		schedules,
		conflicts
	};
};

/**
 * A hover tooltip around `button` that a press closes and keeps shut until
 * the pointer leaves (Radix: the click closes it and only a fresh pointer
 * move after leaving reopens it).
 * TODO(qrp-shadcdn): the stock Tooltip reopens on the hover still pending
 * after a press; this belongs in utils/popup.js.
 *
 * @param {HTMLElement} button the trigger
 * @param {*} content tooltip content
 * @param {object} [options] `{ delayDuration, side }`
 * @returns {*}
 */
export const pressClosedTooltip = (button, content, options = {}) => {
	const ui = state({ open: false, pressed: false });

	button.addEventListener("pointerdown", () => {
		ui.open = false;
		ui.pressed = true;
	}, true);
	button.addEventListener("pointerleave", () => {
		ui.pressed = false;
	});

	return Tooltip({
		delayDuration: options.delayDuration,
		open: () => ui.open,
		onOpenChange: (next) => {
			if(!next || !ui.pressed) {
				ui.open = next;
			}
		}
	}, TooltipTrigger(button), TooltipContent({ side: options.side || "bottom" }, content));
};
