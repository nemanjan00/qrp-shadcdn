/**
 * reui/event-calendar.store.js — the headless EventCalendar engine: state
 * (each field plain, a thunk, or a `[state, "key"]` tuple, with `default*`
 * and `on*Change`), resolved settings, the memoized event index and the
 * imperative api. Reads are reactive (qrp), so views bind straight to it.
 * Ported from ReUI (https://reui.io/docs/components/event-calendar, MIT, Keenthemes).
 */

import { state, batch, untracked } from "@nemanjan00/qrp";
import {
	buildEventIndex,
	defaultEventOrder,
	eventsOverlap,
	getDayKey,
	getRangeKey,
	getViewDateRange,
	mergeEventCalendarI18n,
	stepDate,
	toZoned
} from "./event-calendar.lib.js";

export const BASE_VIEWS = ["month", "week", "day", "days", "agenda"];
export const ALL_VIEWS = BASE_VIEWS.concat(["resource"]);

const DEFAULT_INTERACTIONS = { drag: true, resize: true, selectSlot: true };
const EMPTY_SELECTION = { eventKeys: [], slot: null };
const DEFAULT_WEEKEND_DAYS = [0, 6];
const EMPTY_RESOURCES = [];
const DEFAULT_EVENT_PRIORITY = (event) => event.priority || 0;

/** Option keys whose values are data, so a function there is a reactive thunk. */
export const THUNKABLE_OPTIONS = [
	"events", "view", "date", "dayCount", "selection", "interactions", "viewSettings", "loading", "views",
	"timeZone", "locale", "weekStartsOn", "dayStartHour", "dayEndHour", "slotDuration", "snapDuration",
	"agendaDayCount", "fixedWeeks", "showOutsideDays", "i18n", "resources", "weekendDays", "activation"
];

export const OPTION_KEYS = THUNKABLE_OPTIONS.concat([
	"defaultEvents", "defaultView", "defaultDate", "defaultDayCount", "defaultSelection", "defaultInteractions",
	"defaultViewSettings", "getEventPriority", "eventOrder", "getOccurrences",
	"onEventClick", "onEventDoubleClick", "onEventUpdate", "canDropEvent", "onDragBlocked", "onSlotClick",
	"onSelectSlot", "canSelectSlot", "onRangeChange", "onViewChange", "onDateChange", "onDayCountChange",
	"onSelectionChange", "onInteractionsChange", "onViewSettingsChange", "onEventsChange", "onMoreClick"
]);

const SETTINGS_KEYS = [
	"timeZone", "locale", "weekStartsOn", "views", "dayStartHour", "dayEndHour", "slotDuration", "snapDuration",
	"agendaDayCount", "fixedWeeks", "showOutsideDays", "i18n", "resources", "getEventPriority", "eventOrder",
	"getOccurrences", "weekendDays", "activation"
];

const CALLBACK_KEYS = [
	"onEventClick", "onEventDoubleClick", "onEventUpdate", "canDropEvent", "onDragBlocked", "onSlotClick",
	"onSelectSlot", "canSelectSlot", "onRangeChange", "onViewChange", "onDateChange", "onDayCountChange",
	"onSelectionChange", "onInteractionsChange", "onViewSettingsChange", "onEventsChange", "onMoreClick"
];

const priorityOrderCache = new WeakMap();

const priorityEventOrder = (getEventPriority) => {
	if(!priorityOrderCache.has(getEventPriority)) {
		priorityOrderCache.set(getEventPriority, (a, b) => getEventPriority(b.event) - getEventPriority(a.event) || defaultEventOrder(a, b));
	}

	return priorityOrderCache.get(getEventPriority);
};

const warned = new Set();

const warnOnce = (key, message) => {
	if(!warned.has(key)) {
		warned.add(key);
		console.warn(`[event-calendar] ${message}`);
	}
};

/** Read a reactive key only to subscribe the running effect to it. */
const touch = (value) => value;

const isTuple = (source) => Array.isArray(source) && source.length === 2 && typeof source[1] === "string" && source[0] !== null && typeof source[0] === "object";

const capitalize = (key) => key.charAt(0).toUpperCase() + key.slice(1);

/** Resolve option `key` of `options`, calling it when it is a data thunk. */
export const readOption = (options, key, thunkable) => {
	const value = options[key];

	if(isTuple(value)) {
		return value[0][value[1]];
	}

	return thunkable.includes(key) && typeof value === "function" ? value() : value;
};

const resolveSettings = (raw, options) => {
	const getEventPriority = raw.getEventPriority || DEFAULT_EVENT_PRIORITY;
	const callbacks = Object.fromEntries(CALLBACK_KEYS.map((key) => [key, options[key]]));
	const localeStart = raw.locale && raw.locale.options ? raw.locale.options.weekStartsOn : undefined;

	return Object.assign(callbacks, {
		timeZone: raw.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
		locale: raw.locale,
		weekStartsOn: raw.weekStartsOn !== undefined ? raw.weekStartsOn : (localeStart !== undefined ? localeStart : 0),
		views: raw.views || (raw.resources && raw.resources.length ? ALL_VIEWS : BASE_VIEWS),
		dayStartHour: raw.dayStartHour !== undefined ? raw.dayStartHour : 0,
		dayEndHour: raw.dayEndHour !== undefined ? raw.dayEndHour : 24,
		slotDuration: raw.slotDuration !== undefined ? raw.slotDuration : 30,
		snapDuration: raw.snapDuration !== undefined ? raw.snapDuration : 15,
		agendaDayCount: raw.agendaDayCount !== undefined ? raw.agendaDayCount : 30,
		fixedWeeks: raw.fixedWeeks !== undefined ? raw.fixedWeeks : true,
		showOutsideDays: raw.showOutsideDays !== undefined ? raw.showOutsideDays : true,
		i18n: mergeEventCalendarI18n(raw.i18n),
		resources: raw.resources || EMPTY_RESOURCES,
		getEventPriority,
		eventOrder: raw.eventOrder || priorityEventOrder(getEventPriority),
		getOccurrences: raw.getOccurrences,
		weekendDays: raw.weekendDays || DEFAULT_WEEKEND_DAYS,
		activation: raw.activation
	});
};

/**
 * One state field with controllable() semantics (utils/index.js): a plain
 * value or `default<Key>` seeds internal state, a thunk is read-only (writes
 * go to the callback), a `[state, key]` tuple is two-way, and a write that
 * changes nothing is skipped. Unlike controllable(), internal state is a plain
 * box plus a revision counter instead of a qrp state(), so Dates and event
 * arrays are never wrapped in reactive proxies.
 */
const makeField = (options, key, fallback, callbackKey) => {
	const source = options[key];
	const notify = (value) => {
		if(options[callbackKey]) {
			options[callbackKey](value);
		}
	};

	if(isTuple(source)) {
		const [obj, prop] = source;

		return {
			get: () => obj[prop],
			set: (value) => {
				if(obj[prop] !== value) {
					obj[prop] = value;
					notify(value);
				}
			}
		};
	}

	if(typeof source === "function") {
		return {
			get: source,
			set: (value) => {
				if(untracked(source) !== value) {
					notify(value);
				}
			}
		};
	}

	const rev = state({ n: 0 });
	const seed = options[`default${capitalize(key)}`];
	const box = { value: source !== undefined ? source : (seed !== undefined ? seed : fallback) };

	return {
		get: () => {
			touch(rev.n);

			return box.value;
		},
		set: (value) => {
			if(box.value !== value) {
				box.value = value;
				rev.n += 1;
				notify(value);
			}
		}
	};
};

/**
 * Build a calendar instance from EventCalendar options.
 *
 * @param {object} options option props (values, thunks or tuples; callbacks)
 * @returns {object} instance `{ api, settings(), getState(), sel, internals }`
 */
export const createEventCalendar = (options = {}) => {
	const read = (key) => readOption(options, key, THUNKABLE_OPTIONS);

	let lastRaw = null;
	let settingsCache = null;

	const settings = () => {
		const raw = Object.fromEntries(SETTINGS_KEYS.map((key) => [key, read(key)]));

		if(!lastRaw || SETTINGS_KEYS.some((key) => raw[key] !== lastRaw[key])) {
			lastRaw = raw;
			settingsCache = resolveSettings(raw, options);
		}

		return settingsCache;
	};

	const resolveView = (view) => {
		const views = settings().views;

		if(views.includes(view)) {
			return view;
		}

		const fallback = views[0] || "month";

		warnOnce(`view-${view}`, `view "${view}" is not in views [${views.join(", ")}]; falling back to "${fallback}".`);

		return fallback;
	};

	const fields = {
		view: makeField(options, "view", "month", "onViewChange"),
		date: makeField(options, "date", new Date(), "onDateChange"),
		dayCount: makeField(options, "dayCount", 3, "onDayCountChange"),
		events: makeField(options, "events", [], "onEventsChange"),
		selection: makeField(options, "selection", EMPTY_SELECTION, "onSelectionChange"),
		interactions: makeField(options, "interactions", null, "onInteractionsChange"),
		viewSettings: makeField(options, "viewSettings", {}, "onViewSettingsChange")
	};

	const transient = state({ drag: 0, slotDraft: 0 });
	const holder = { drag: null, slotDraft: null, rootEl: null, scrollHandler: null };

	let interactionsCache = null;

	const mergedInteractions = (input) => {
		if(!interactionsCache || interactionsCache.input !== input) {
			interactionsCache = { input, merged: Object.assign({}, DEFAULT_INTERACTIONS, input) };
		}

		return interactionsCache.merged;
	};

	let rangeCache = null;

	const sel = {
		view: () => resolveView(fields.view.get()),
		date: () => fields.date.get(),
		dayCount: () => Math.max(1, fields.dayCount.get()),
		events: () => fields.events.get() || [],
		selection: () => fields.selection.get() || EMPTY_SELECTION,
		interactions: () => mergedInteractions(fields.interactions.get() || options.defaultInteractions || {}),
		viewSettings: () => fields.viewSettings.get() || {},
		loading: () => Boolean(read("loading")),
		drag: () => {
			touch(transient.drag);

			return holder.drag;
		},
		slotDraft: () => {
			touch(transient.slotDraft);

			return holder.slotDraft;
		},
		ranges: () => {
			const s = settings();
			const view = sel.view();
			const date = sel.date();
			const dayCount = sel.dayCount();
			const key = [view, date.getTime(), dayCount, s.timeZone, s.weekStartsOn, s.agendaDayCount, s.fixedWeeks].join("|");

			if(!rangeCache || rangeCache.key !== key) {
				rangeCache = {
					key,
					value: getViewDateRange(view, date, {
						timeZone: s.timeZone,
						weekStartsOn: s.weekStartsOn,
						dayCount,
						agendaDayCount: s.agendaDayCount,
						fixedWeeks: s.fixedWeeks
					})
				};
			}

			return rangeCache.value;
		},
		visibleRange: () => sel.ranges().visibleRange,
		activeRange: () => sel.ranges().activeRange
	};

	const getState = () => ({
		view: sel.view(),
		date: sel.date(),
		dayCount: sel.dayCount(),
		visibleRange: sel.visibleRange(),
		activeRange: sel.activeRange(),
		events: sel.events(),
		selection: sel.selection(),
		interactions: sel.interactions(),
		loading: sel.loading(),
		drag: sel.drag(),
		slotDraft: sel.slotDraft(),
		viewSettings: sel.viewSettings()
	});

	const setField = (key, value) => batch(() => fields[key].set(value));

	let indexCache = null;

	const indexKey = (events, range) => {
		const s = settings();

		return { events, rangeKey: getRangeKey(range), timeZone: s.timeZone, weekStartsOn: s.weekStartsOn, eventOrder: s.eventOrder, getOccurrences: s.getOccurrences };
	};

	const sameKey = (a, b) => Boolean(a) && Object.keys(b).every((key) => a[key] === b[key]);

	const build = (events, range) => {
		const s = settings();

		return buildEventIndex(events, range, {
			timeZone: s.timeZone,
			weekStartsOn: s.weekStartsOn,
			eventOrder: s.eventOrder,
			getOccurrences: s.getOccurrences
		});
	};

	const getIndex = () => {
		const events = sel.events();
		const range = sel.visibleRange();
		const key = indexKey(events, range);

		if(!indexCache || !sameKey(indexCache.key, key)) {
			indexCache = { key, index: build(events, range) };
		}

		return indexCache.index;
	};

	let outsideCache = null;

	const remapSelectionKey = (id, oldKey, nextStart) => {
		const newKey = `${id}::${nextStart.toISOString()}`;
		const selection = sel.selection();

		if(newKey === oldKey || !selection.eventKeys.includes(oldKey)) {
			return;
		}

		setField("selection", Object.assign({}, selection, {
			eventKeys: selection.eventKeys.map((key) => (key === oldKey ? newKey : key))
		}));
	};

	const applyProposedUpdate = (update, extraPatch) => {
		const s = settings();
		const result = s.onEventUpdate ? s.onEventUpdate(update) : undefined;

		if(result === false) {
			return null;
		}

		const adjustment = result && typeof result === "object" ? result : {};
		const timing = {
			start: adjustment.start || update.start,
			end: adjustment.end || update.end,
			allDay: adjustment.allDay !== undefined ? adjustment.allDay : update.allDay
		};
		const adjusted = Object.assign({}, timing, update.resourceId !== undefined ? { resourceId: update.resourceId } : {});
		const stored = sel.events().find((event) => event.id === update.event.id);
		const oldKey = update.occurrence ? update.occurrence.key : (stored ? `${stored.id}::${stored.start.toISOString()}` : null);

		batch(() => {
			if(oldKey) {
				remapSelectionKey(update.event.id, oldKey, adjusted.start);
			}

			setField("events", sel.events().map((event) => (event.id === update.event.id ? Object.assign({}, event, extraPatch, adjusted) : event)));
		});

		return timing;
	};

	const stepOpts = () => ({ timeZone: settings().timeZone, dayCount: sel.dayCount(), agendaDayCount: settings().agendaDayCount });

	const api = {
		next: () => setField("date", stepDate(sel.view(), sel.date(), 1, stepOpts())),
		prev: () => setField("date", stepDate(sel.view(), sel.date(), -1, stepOpts())),
		today: () => setField("date", new Date()),
		goTo: (date) => setField("date", date),
		setView: (view, opts) => batch(() => {
			if(opts && opts.dayCount !== undefined) {
				setField("dayCount", Math.max(1, opts.dayCount));
			}

			setField("view", resolveView(view));
		}),
		setDayCount: (count) => setField("dayCount", Math.max(1, count)),
		getEvents: () => sel.events(),
		getEvent: (id) => sel.events().find((event) => event.id === id),
		setEvents: (events) => setField("events", events),
		addEvent: (event) => setField("events", sel.events().concat([event])),
		updateEvent: (id, patch) => {
			const event = api.getEvent(id);

			if(!event) {
				return;
			}

			const merged = Object.assign({}, event, patch);
			const timingChanged = patch.start !== undefined || patch.end !== undefined || patch.allDay !== undefined;

			if(timingChanged && settings().onEventUpdate) {
				const rest = Object.fromEntries(Object.entries(patch).filter(([key]) => !["start", "end", "allDay"].includes(key)));

				applyProposedUpdate({ event: merged, occurrence: null, start: merged.start, end: merged.end, allDay: merged.allDay || false, source: "api" }, rest);
				return;
			}

			batch(() => {
				if(timingChanged) {
					remapSelectionKey(id, `${id}::${event.start.toISOString()}`, merged.start);
				}

				setField("events", sel.events().map((e) => (e.id === id ? merged : e)));
			});
		},
		removeEvent: (id) => setField("events", sel.events().filter((event) => event.id !== id)),
		getOccurrences: (range) => {
			if(!range) {
				return getIndex().occurrences;
			}

			const visible = sel.visibleRange();

			if(range.start >= visible.start && range.end <= visible.end) {
				return getIndex().occurrences.filter((occ) => eventsOverlap(occ, range));
			}

			const events = sel.events();
			const key = indexKey(events, range);

			if(!outsideCache || !sameKey(outsideCache.key, key)) {
				outsideCache = { key, occurrences: build(events, range).occurrences };
			}

			return outsideCache.occurrences;
		},
		getOccurrencesForDay: (day) => {
			const bucket = getIndex().byDay.get(getDayKey(day, settings().timeZone));

			if(!bucket) {
				return [];
			}

			const seen = new Set();

			return bucket.allDay.concat(bucket.timed).filter((seg) => {
				if(seen.has(seg.occurrence.key)) {
					return false;
				}

				seen.add(seg.occurrence.key);

				return true;
			}).map((seg) => seg.occurrence);
		},
		findOverlapping: ({ start, end, excludeEventId }) => api.getOccurrences({ start, end }).filter((occ) => occ.eventId !== excludeEventId),
		select: (partial) => {
			const current = sel.selection();

			setField("selection", {
				eventKeys: partial.eventKeys || current.eventKeys,
				slot: partial.slot !== undefined ? partial.slot : current.slot
			});
		},
		selectEvent: (key, opts) => {
			const current = sel.selection();
			const eventKeys = (() => {
				if(!opts || !opts.additive) {
					return [key];
				}

				return current.eventKeys.includes(key) ? current.eventKeys.filter((k) => k !== key) : current.eventKeys.concat([key]);
			})();

			setField("selection", Object.assign({}, current, { eventKeys }));
		},
		clearSelection: () => setField("selection", EMPTY_SELECTION),
		setInteractions: (patch) => setField("interactions", Object.assign({}, sel.interactions(), patch)),
		setViewSettings: (patch) => setField("viewSettings", Object.assign({}, sel.viewSettings(), patch)),
		getVisibleRange: () => sel.visibleRange(),
		getActiveRange: () => sel.activeRange(),
		toZoned: (date) => toZoned(date, settings().timeZone),
		scrollToTime: (time) => {
			if(holder.scrollHandler) {
				holder.scrollHandler(time);
			}
		}
	};

	const internals = {
		getIndex,
		setDrag: (drag) => {
			holder.drag = drag;
			transient.drag += 1;
		},
		setSlotDraft: (draft) => {
			holder.slotDraft = draft;
			transient.slotDraft += 1;
		},
		registerScrollHandler: (handler) => {
			holder.scrollHandler = handler;
		},
		applyProposedUpdate,
		getRootEl: () => holder.rootEl,
		setRootEl: (node) => {
			holder.rootEl = node;
		}
	};

	return { api, settings, getState, sel, internals, options };
};
