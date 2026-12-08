/**
 * reui/gantt.js — Gantt: a resource tree beside a zoomable, infinitely
 * scrolling timeline, with draggable/resizable bars, summary rollups,
 * baselines, dependency arrows, off days and time zones.
 *
 *   Gantt({ defaultEvents, resources, defaultScale: "month", treePanel: { width: 240 } },
 *     GanttNav(), GanttView())
 *
 * See reui/gantt.core.js for the option contract.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { el } from "@nemanjan00/qrp";
import { parseArgs, cn } from "../utils/index.js";
import { GanttContext, createGanttState, memo, isCallbackKey, readSource, OPTION_KEYS, VIEW_CONFIG_KEYS, DEFAULT_VIEW_CONFIG, warnOnce } from "./gantt.core.js";

import * as lib from "./gantt.lib.js";
import * as recurrence from "./gantt.recurrence.js";
import * as i18n from "./gantt.i18n.js";

/**
 * The Gantt's framework-free helpers (ReUI's gantt-lib, gantt-recurrence and
 * gantt-i18n) as one namespace — `toZoned`, `zonedStartOfDay`,
 * `resolveOffDay`, `buildEventIndex`, `packTimedSegments`, `expandRecurrence`,
 * `mergeGanttI18n`… — so their generic names never collide with other pieces
 * in this entry.
 */
export const ganttLib = /* @__PURE__ */ Object.freeze(Object.assign({}, lib, recurrence, i18n));

export { getGanttDateRange, stepGanttDate, buildDependencyPath, reorderResources } from "./gantt.lib.js";
export { mergeGanttI18n } from "./gantt.i18n.js";
export { GanttContext, createGanttState, getGanttNodeSchedules, resolveScheduleMode, resolveTimelineLines } from "./gantt.core.js";
export { GanttNav, GanttNavToday, GanttNavPrev, GanttNavNext, GanttTitle, GanttScaleSwitcher, GanttDatePicker, GanttToolbar, GANTT_SCALES } from "./gantt.nav.js";
export { GanttBar, GANTT_COLORS } from "./gantt.bar.js";
export { GanttView } from "./gantt.view.js";
export { GANTT_ACTIVATION, cancelActiveGanttGestures } from "./gantt.dnd.js";

/**
 * Gantt root: provider + container.
 *
 * @param {object} props options (see the file header), view config, el() props
 * @param {...*} children GanttNav, GanttToolbar, GanttView, any layout
 * @returns {HTMLElement}
 */
export const Gantt = (...args) => {
	const { props, children } = parseArgs(args);
	const options = {};
	const view = {};
	const rest = {};

	Object.keys(props).forEach((key) => {
		if(OPTION_KEYS.includes(key)) {
			options[key] = props[key];
		} else if(VIEW_CONFIG_KEYS.includes(key)) {
			view[key] = props[key];
		} else if(!["class", "calendar", "apiRef", "setApi"].includes(key)) {
			rest[key] = props[key];
		}
	});

	if(props.calendar && Object.keys(options).length > 0) {
		warnOnce("calendar-and-options", "both `calendar` and option props were passed; option props are ignored when adopting an instance.");
	}

	const engine = props.calendar || createGanttState(options);
	const viewConfig = memo(() => Object.keys(view).reduce((acc, key) => {
		const resolved = isCallbackKey(key) ? view[key] : readSource(view[key]);

		if(resolved !== undefined) {
			acc[key] = resolved;
		}

		return acc;
	}, Object.assign({}, DEFAULT_VIEW_CONFIG)), (a, b) => Object.keys(a).length === Object.keys(b).length &&
		Object.keys(a).every((key) => Object.is(a[key], b[key])));
	const gantt = Object.assign({}, engine, { viewConfig, view });

	if(props.setApi) {
		props.setApi(engine.api);
	}

	// React-style `apiRef` (`{ current }` or a function), kept for ReUI parity.
	if(props.apiRef) {
		if(typeof props.apiRef === "function") {
			props.apiRef(engine.api);
		} else {
			props.apiRef.current = engine.api;
		}
	}

	const root = el("div", Object.assign({ "data-slot": "gantt" }, rest, {
		class: cn("text-foreground flex min-h-0 min-w-0 flex-col text-xs", props.class)
	}), ...children, el("div", { "data-slot": "gantt-announcer", "aria-live": "polite", class: "sr-only" }));

	GanttContext.provide(root, gantt);
	queueMicrotask(() => engine.emitRangeIfChanged());

	return root;
};

