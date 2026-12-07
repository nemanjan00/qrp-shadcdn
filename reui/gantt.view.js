/**
 * reui/gantt.view.js — GanttView: the split body of a Gantt. A resource tree
 * (with optional columns, row checkboxes, collapsible groups and drag
 * reorder) beside the timeline: a two-row axis, an off-day/today backdrop,
 * the now line, packed bars per row, summary rollups, baselines, dependency
 * arrows, the schedule hint, edge chips for off-screen bars, a zoom control
 * and infinite horizontal scrolling. Both panes scroll in lockstep.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { el, state, list, when, untracked, onChange, onDispose } from "@nemanjan00/qrp";
import { addDays, addMinutes, addMonths, format, getWeek, startOfMonth, startOfQuarter, startOfWeek } from "date-fns";
import { parseArgs, pick, cn, uid } from "../utils/index.js";
import { Button } from "../components/button.js";
import { ScrollArea, ScrollBar } from "../components/scroll-area.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import { ContextMenu, ContextMenuTrigger, ContextMenuContent } from "../components/context-menu.js";
import { PlusIcon, MinusIcon, GripVerticalIcon, ChevronRightIcon, ChevronLeftIcon, CheckIcon } from "../icons/index.js";
import { ganttPart, memo, box, resolveScheduleMode, resolveTimelineLines, DEFAULT_ROW_ALIGN } from "./gantt.core.js";
import { ganttBar } from "./gantt.bar.js";
import { cancelActiveGanttGestures, ganttGestures, markGestureEnd, wasRecentDrag } from "./gantt.dnd.js";
import {
	buildDependencyPath, getBaselineVariance, getDayKey, getLaneKey, getRangeKey, MIN_PACK_SLOT, packTimedSegments,
	reorderResources, resolveEventBaseline, resolveOffDay, toZoned, zonedStartOfDay
} from "./gantt.lib.js";

const LANE_HEIGHT_REM = 1.25;
const LANE_GAP_REM = 0.1875;
const ROW_PADDING_REM = 0.5;
const GHOST_HEIGHT_REM = 1.25;
const AUTO_LABEL_MIN_REM = 7;
const DEFAULT_TREE_PANEL = { width: 288, minWidth: 180, maxWidth: 640, resizable: true, nameColumnWidth: 208 };
const DEFAULT_COLUMN_WIDTH = 96;
const DEFAULT_ZOOM_RANGE = { min: 0.5, max: 3 };
const MIN_TIMELINE_WIDTH = 200;
const INFINITE_EDGE_PX = 160;
const NOW_TICK_MS = 30000;
const DAY_TICK_MS = 60000;
const ZOOM_TOOLTIP_DELAY = 600;
const DAY_MS = 24 * 60 * 60000;

const OFF_DAY_BODY = "bg-muted/25 bg-[repeating-linear-gradient(135deg,transparent,transparent_5px,color-mix(in_oklab,var(--color-border)_35%,transparent)_5px,color-mix(in_oklab,var(--color-border)_35%,transparent)_6px)]";
const DASHED_LINE = "bg-[repeating-linear-gradient(to_bottom,var(--color-border)_0,var(--color-border)_3px,transparent_3px,transparent_6px)]";
const CHECKBOX_CLASS = "peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input shadow-xs outline-none group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary";

const flag = (value) => (value ? "true" : null);
const present = (value) => (value ? "" : null);
const pct = (fraction) => `${fraction * 100}%`;

/** Lowest lane free for [startMs, endMs) among a row's segments (MIN_PACK_SLOT padded). */
const lowestFreeLane = (segments, startMs, endMs) => {
	const padMs = MIN_PACK_SLOT * 60000;
	const to = Math.max(endMs, startMs + padMs);
	const busy = new Set(segments.filter((segment) => {
		const segStart = segment.occurrence.start.getTime();
		const segEnd = Math.max(segment.occurrence.end.getTime(), segStart + padMs);

		return segStart < to && segEnd > startMs;
	}).map((segment) => segment.column || 0));
	let lane = 0;

	while(busy.has(lane)) {
		lane += 1;
	}

	return lane;
};

/** Pointer x against an element's time axis (mirrored in RTL): fraction + snapped px offset. */
const trackPoint = (node, clientX) => {
	const rect = node.getBoundingClientRect();
	const rtl = getComputedStyle(node).direction === "rtl";
	const offset = rtl ? rect.right - clientX : clientX - rect.left;
	const snapped = rtl ? rect.right - Math.round(clientX) : Math.round(clientX) - rect.left;

	return { fraction: rect.width > 0 ? offset / rect.width : 0, offset: snapped };
};

const trackFraction = (node, clientX) => trackPoint(node, clientX).fraction;

const laneTopRem = (laneOffsetRem, lane, laneHeightRem, laneGapRem) => laneOffsetRem + lane * (laneHeightRem + laneGapRem);

const laneBlockRem = (count, laneHeightRem, laneGapRem) => count * laneHeightRem + (count - 1) * laneGapRem;

/** A row of `count` lanes: lane 0 keeps its one-lane inset, growth goes below. */
const rowLayoutRem = (count, m) => {
	const laneOffsetRem = Math.max((m.minRow - m.laneHeight) / 2, m.rowPadding);
	const blockRem = laneBlockRem(count, m.laneHeight, m.laneGap);

	return { laneOffsetRem, heightRem: Math.max(m.minRow, laneOffsetRem + blockRem + m.rowPadding) };
};

const getPaneViewport = (pane) => (pane ? pane.querySelector("[data-slot=scroll-area-viewport]") : null);
const getScrollStart = (viewport) => Math.abs(viewport.scrollLeft);
const setScrollStart = (viewport, value) => {
	viewport.scrollLeft = getComputedStyle(viewport).direction === "rtl" ? -value : value;
};

const axisRange = (viewport) => {
	const axis = viewport ? viewport.querySelector("[data-gantt-axis]") : null;
	const start = Number(axis && axis.dataset.ganttRangeStart);
	const end = Number(axis && axis.dataset.ganttRangeEnd);

	return !axis || Number.isNaN(start) || Number.isNaN(end) ? null : { start, end };
};

const milestoneInset = (from, laneHeightRem) => `clamp(0rem, ${from * 100}% - ${laneHeightRem / 2}rem, 100% - ${laneHeightRem}rem)`;

/** Header model per scale: bottom row units, top row groups. */
const buildUnits = (ctx) => {
	const { scale, range, timeZone, settings, offDays, interval, metrics, todayDayKey } = ctx;
	const units = [];
	const groups = [];
	const rangeEndMs = range.end.getTime();
	const locale = { locale: settings.locale };
	const todayStartMs = zonedStartOfDay(new Date(), timeZone).getTime();
	const unitWidths = (metrics && metrics.unitWidths) || {};
	const pushGroup = (key, label, weight) => {
		const last = groups[groups.length - 1];

		if(last && last.key === key) {
			last.span += weight;
		} else {
			groups.push({ key, label, span: weight });
		}
	};
	const walk = (first, nextOf, visit) => {
		let cursor = first;

		while(cursor.getTime() < rangeEndMs) {
			const next = nextOf(cursor);

			visit(cursor, next);
			cursor = next;
		}
	};

	if(scale === "day") {
		const labelFormat = interval % 60 === 0 ? settings.i18n.formats.timeGutter : "h:mm";

		walk(zonedStartOfDay(range.start, timeZone), (day) => zonedStartOfDay(addDays(toZoned(day, timeZone), 1), timeZone), (dayCursor, nextDay) => {
			const zonedDay = toZoned(dayCursor, timeZone);
			const dayMinutes = (nextDay.getTime() - dayCursor.getTime()) / 60000;
			const dayOff = resolveOffDay(dayCursor, timeZone, offDays === undefined ? true : offDays);
			const steps = Math.ceil(dayMinutes / interval);
			const span = Array.from({ length: steps }).reduce((acc, _, i) => {
				const m = i * interval;
				const time = addMinutes(zonedDay, m);
				const weight = Math.min(interval, dayMinutes - m) / interval;

				units.push({ key: `${getDayKey(dayCursor, timeZone)}-m${m}`, label: format(time, labelFormat, locale), ms: time.getTime(), weight, isOff: dayOff });

				return acc + weight;
			}, 0);

			groups.push({ key: getDayKey(dayCursor, timeZone), label: format(zonedDay, settings.i18n.formats.dayTitle, locale), span });
		});

		return { units, groups, unitWidthRem: unitWidths.day === undefined ? Math.max(2.5, 5 * (interval / 60)) : unitWidths.day };
	}

	if(scale === "quarter") {
		walk(zonedStartOfDay(range.start, timeZone), (cursor) => zonedStartOfDay(addDays(toZoned(cursor, timeZone), 7), timeZone), (cursor, next) => {
			const zoned = toZoned(cursor, timeZone);
			const weight = (next.getTime() - cursor.getTime()) / (7 * DAY_MS);

			units.push({
				key: getDayKey(cursor, timeZone),
				label: format(zoned, "MMM d", locale),
				ms: cursor.getTime(),
				weight,
				isToday: todayStartMs >= cursor.getTime() && todayStartMs < next.getTime()
			});
			pushGroup(format(zoned, "yyyy-MM"), format(zoned, "MMMM", locale), weight);
		});

		return { units, groups, unitWidthRem: unitWidths.quarter === undefined ? 8 : unitWidths.quarter };
	}

	if(scale === "year") {
		walk(startOfMonth(toZoned(range.start, timeZone)), (cursor) => startOfMonth(addMonths(cursor, 1)), (cursor, next) => {
			const weight = (next.getTime() - cursor.getTime()) / DAY_MS;
			const quarterStart = startOfQuarter(cursor);

			units.push({
				key: format(cursor, "yyyy-MM"),
				label: format(cursor, "MMM", locale),
				ms: cursor.getTime(),
				weight,
				isToday: todayStartMs >= cursor.getTime() && todayStartMs < next.getTime()
			});
			pushGroup(format(quarterStart, "yyyy-QQQ"), format(quarterStart, "QQQ yyyy", locale), weight);
		});

		return { units, groups, unitWidthRem: unitWidths.year === undefined ? 10 : unitWidths.year };
	}

	walk(zonedStartOfDay(range.start, timeZone), (cursor) => zonedStartOfDay(addDays(toZoned(cursor, timeZone), 1), timeZone), (cursor, nextDay) => {
		const zoned = toZoned(cursor, timeZone);
		const weight = (nextDay.getTime() - cursor.getTime()) / DAY_MS;
		const weekNumber = getWeek(zoned, { locale: settings.locale, weekStartsOn: settings.weekStartsOn });
		const weekStart = startOfWeek(zoned, { weekStartsOn: settings.weekStartsOn });

		units.push({
			key: getDayKey(cursor, timeZone),
			label: format(zoned, "EEE d", locale),
			ms: cursor.getTime(),
			weight,
			isToday: getDayKey(cursor, timeZone) === todayDayKey,
			isOff: resolveOffDay(cursor, timeZone, offDays === undefined ? true : offDays)
		});
		pushGroup(`w-${format(weekStart, "yyyy-MM-dd")}`, `${settings.i18n.labels.week(weekNumber)} ${format(weekStart, "MMM d", locale)} - ${format(addDays(weekStart, 6), "d", locale)}`, weight);
	});

	return { units, groups, unitWidthRem: unitWidths[scale] === undefined ? (scale === "week" ? 10 : 4) : unitWidths[scale] };
};

const sameOccurrences = (a, b) => a.length === b.length && a.every((occ, i) => occ.key === b[i].key &&
	occ.start.getTime() === b[i].start.getTime() &&
	occ.end.getTime() === b[i].end.getTime() &&
	occ.event === b[i].event);

const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Render the whole body for a known gantt instance.
 *
 * @param {object} gantt
 * @param {{interval?: number}} own
 * @returns {HTMLElement}
 */
const buildView = (gantt, own) => {
	const settings = gantt.settings;
	const config = gantt.viewConfig;
	const st = gantt.getState;
	const gestures = ganttGestures(gantt);
	const initial = untracked(() => ({ config: config(), timeZone: settings().timeZone }));
	const ui = state({
		collapsed: box(initial.config.defaultCollapsedGroups || []),
		zoom: initial.config.defaultZoom === undefined ? 1 : initial.config.defaultZoom,
		treeWidth: Object.assign({}, DEFAULT_TREE_PANEL, initial.config.treePanel).width,
		containerWidth: 0,
		selected: box([]),
		panning: false,
		reorder: box(null),
		dayTick: 0,
		now: Date.now(),
		chips: box([])
	});
	const timers = [
		setInterval(() => {
			ui.now = Date.now();
		}, NOW_TICK_MS),
		setInterval(() => {
			ui.dayTick += 1;
		}, DAY_TICK_MS)
	];

	onDispose(() => timers.forEach((timer) => clearInterval(timer)));

	const scale = memo(() => st().scale);
	const range = memo(() => st().visibleRange, (a, b) => getRangeKey(a) === getRangeKey(b));
	const rangeStartMs = () => range().start.getTime();
	const rangeEndMs = () => range().end.getTime();
	const rangeKey = () => getRangeKey(range());
	const timeZone = () => settings().timeZone;
	const occurrences = memo(() => gantt.internals.getIndex().occurrences, sameOccurrences);
	const allEvents = memo(() => st().events);
	const collapsedIds = () => config().collapsedGroups || ui.collapsed.v;
	const metrics = memo(() => {
		const m = config().metrics || {};
		const pick2 = (key, fallback) => (m[key] === undefined ? fallback : m[key]);

		return {
			laneHeight: pick2("laneHeight", LANE_HEIGHT_REM),
			rowPadding: pick2("rowPadding", ROW_PADDING_REM),
			laneGap: pick2("laneGap", LANE_GAP_REM),
			minRow: pick2("minRowHeight", 2.5),
			ghostHeight: pick2("ghostHeight", GHOST_HEIGHT_REM),
			minTimelineWidth: pick2("minTimelineWidth", MIN_TIMELINE_WIDTH),
			infiniteEdge: pick2("infiniteScrollEdge", INFINITE_EDGE_PX),
			autoLabelMin: pick2("autoLabelMin", AUTO_LABEL_MIN_REM)
		};
	}, sameJson);
	const interval = () => Math.min(Math.max(own.interval === undefined ? config().interval : own.interval, 15), 240);
	const snapMin = () => (scale() === "day" ? settings().snapDuration : 24 * 60);
	const treeConfig = memo(() => Object.assign({}, DEFAULT_TREE_PANEL, config().treePanel), sameJson);
	const columns = () => config().columns || [];

	const rows = memo(() => {
		const collapsed = new Set(collapsedIds());
		const result = [];
		const walk = (resources, depth, parentId) => resources.forEach((resource) => {
			const isGroup = Boolean(resource.children && resource.children.length);
			const isCollapsed = collapsed.has(resource.id);

			result.push({ resource, parentId, depth, isGroup, collapsed: isCollapsed });

			if(isGroup && !isCollapsed) {
				walk(resource.children, depth + 1, resource.id);
			}
		});

		walk(settings().resources, 0, null);

		return result;
	}, (a, b) => a.length === b.length && a.every((row, i) => row.resource === b[i].resource && row.collapsed === b[i].collapsed &&
		row.depth === b[i].depth && row.parentId === b[i].parentId && row.isGroup === b[i].isGroup));

	const unitModel = memo(() => {
		ui.dayTick;

		return buildUnits({
			scale: scale(),
			range: range(),
			timeZone: timeZone(),
			settings: settings(),
			offDays: config().offDays,
			interval: interval(),
			metrics: config().metrics,
			todayDayKey: getDayKey(new Date(), timeZone())
		});
	}, sameJson);

	const zoomRange = () => Object.assign({}, DEFAULT_ZOOM_RANGE, config().zoomRange);
	const clampZoom = (value) => Math.min(Math.max(value, zoomRange().min), zoomRange().max);
	const zoom = () => clampZoom(config().zoom === undefined ? ui.zoom : config().zoom);
	const setZoomValue = (next) => untracked(() => {
		const clamped = clampZoom(next);

		if(config().zoom === undefined) {
			ui.zoom = clamped;
		}

		if(config().onZoomChange) {
			config().onZoomChange(clamped);
		}
	});
	const canZoomIn = () => zoom() < zoomRange().max - 1e-9;
	const canZoomOut = () => zoom() > zoomRange().min + 1e-9;
	const trackRemWidth = () => unitModel().units.length * unitModel().unitWidthRem * zoom();
	const trackWidth = () => `${trackRemWidth()}rem`;
	const unitFractions = memo(() => {
		const units = unitModel().units;
		const total = units.reduce((sum, unit) => sum + unit.weight, 0);

		return units.reduce((acc, unit) => {
			acc.list.push({ unit, start: acc.at / total, width: unit.weight / total });
			acc.at += unit.weight;

			return acc;
		}, { list: [], at: 0 }).list;
	});
	const uniform = () => {
		const units = unitModel().units;

		return units.every((unit) => Math.abs(unit.weight - units[0].weight) < 1e-9);
	};
	const groupBoundaries = memo(() => {
		const { units, groups } = unitModel();
		const total = units.reduce((sum, unit) => sum + unit.weight, 0);

		return groups.slice(0, -1).reduce((acc, group) => {
			acc.at += group.span;
			acc.list.push(acc.at / total);

			return acc;
		}, { list: [], at: 0 }).list;
	});
	const resolveHintStop = (fraction) => {
		const fractions = untracked(unitFractions);
		const index = fractions.findIndex((entry, i) => fraction < entry.start + entry.width || i === fractions.length - 1);

		if(index < 0) {
			return null;
		}

		const entry = fractions[index];
		const next = fractions[index + 1];

		return { index, center: entry.start + entry.width / 2, ms: entry.unit.ms, endMs: next ? next.unit.ms : entry.unit.ms };
	};

	const descendantIds = memo(() => {
		const map = new Map();
		const walk = (resource) => {
			const ids = (resource.children || []).flatMap((child) => [child.id].concat(walk(child)));

			map.set(resource.id, ids);

			return ids;
		};

		settings().resources.forEach(walk);

		return map;
	});

	const subtreeProgress = memo(() => {
		const events = allEvents();
		const groupRows = rows().filter((row) => row.isGroup);

		if(config().getSummaryProgress) {
			const byResource = events.reduce((map, ev) => {
				if(ev.resourceId) {
					map.set(ev.resourceId, (map.get(ev.resourceId) || []).concat([ev]));
				}

				return map;
			}, new Map());

			return new Map(groupRows.map((row) => [row.resource.id, config().getSummaryProgress({
				resource: row.resource,
				events: (descendantIds().get(row.resource.id) || []).flatMap((id) => byResource.get(id) || [])
			})]));
		}

		const perResource = events.reduce((map, ev) => {
			if(!ev.resourceId) {
				return map;
			}

			const agg = map.get(ev.resourceId) || { weighted: 0, total: 0, saw: false };
			const dur = Math.max(ev.end.getTime() - ev.start.getTime(), 1);

			agg.total += dur;

			if(typeof ev.progress === "number") {
				agg.saw = true;
				agg.weighted += ev.progress * dur;
			}

			map.set(ev.resourceId, agg);

			return map;
		}, new Map());

		return new Map(groupRows.map((row) => {
			const sums = (descendantIds().get(row.resource.id) || []).reduce((acc, id) => {
				const agg = perResource.get(id);

				if(agg) {
					acc.total += agg.total;

					if(agg.saw) {
						acc.saw = true;
						acc.weighted += agg.weighted;
					}
				}

				return acc;
			}, { weighted: 0, total: 0, saw: false });

			return [row.resource.id, sums.saw && sums.total > 0 ? Math.min(Math.max(Math.round(sums.weighted / sums.total), 0), 100) : null];
		}));
	});

	const lanes = { memory: new Map() };

	const draftLayout = memo(() => {
		const slotDraft = st().slotDraft;

		if(!slotDraft || !slotDraft.resourceId) {
			return null;
		}

		return { resourceId: slotDraft.resourceId, startMs: slotDraft.start.getTime(), endMs: slotDraft.end.getTime() };
	}, (a, b) => a === b || (a !== null && b !== null && a.resourceId === b.resourceId && a.startMs === b.startMs && a.endMs === b.endMs));

	const baseRowBars = memo(() => {
		const startMs = rangeStartMs();
		const endMs = rangeEndMs();
		const totalMin = (endMs - startMs) / 60000;
		const m = metrics();
		const resolved = settings();
		const cfg = config();
		const previousLanes = lanes.memory;
		const nextLanes = new Map();
		const minutes = (ms) => (ms - startMs) / 60000;
		const byResource = new Map();
		const envelopes = new Map();

		occurrences().forEach((occ) => {
			const rid = occ.event.resourceId;

			if(!rid) {
				return;
			}

			byResource.set(rid, (byResource.get(rid) || []).concat([occ]));

			const fromMin = Math.max(minutes(occ.start.getTime()), 0);
			const toMin = Math.min(minutes(occ.end.getTime()), totalMin);
			const env = envelopes.get(rid);

			envelopes.set(rid, env ? { fromMin: Math.min(env.fromMin, fromMin), toMin: Math.max(env.toMin, toMin) } : { fromMin, toMin });
		});

		const baselinesByResource = new Map();
		const latestEndByResource = new Map();

		if(cfg.baselineBars) {
			allEvents().forEach((event) => {
				if(!event.resourceId) {
					return;
				}

				const prev = latestEndByResource.get(event.resourceId);

				if(prev === undefined || event.end.getTime() > prev) {
					latestEndByResource.set(event.resourceId, event.end.getTime());
				}

				const baseline = resolveEventBaseline(event);

				if(!baseline) {
					return;
				}

				const bStart = baseline.start.getTime();
				const bEnd = baseline.end.getTime();
				const visible = baseline.milestone ? bStart >= startMs && bStart <= endMs : bStart < endMs && bEnd > startMs;

				if(visible) {
					baselinesByResource.set(event.resourceId, (baselinesByResource.get(event.resourceId) || []).concat([{ event, baseline }]));
				}
			});
		}

		const map = new Map(rows().map((row) => {
			const segments = (byResource.get(row.resource.id) || []).map((occurrence) => ({
				occurrence,
				day: new Date(startMs),
				isStart: occurrence.start.getTime() >= startMs,
				isEnd: occurrence.end.getTime() <= endMs,
				continuesBefore: occurrence.start.getTime() < startMs,
				continuesAfter: occurrence.end.getTime() > endMs,
				startMin: Math.max(minutes(occurrence.start.getTime()), 0),
				endMin: Math.min(minutes(occurrence.end.getTime()), totalMin)
			}));
			const mode = resolveScheduleMode(row.resource, cfg.scheduleMode);

			packTimedSegments(segments, { mode, preferredLanes: previousLanes });
			segments.forEach((segment) => nextLanes.set(getLaneKey(segment.occurrence), {
				lane: segment.column || 0,
				startMs: segment.occurrence.start.getTime(),
				endMs: segment.occurrence.end.getTime()
			}));

			const laneCount = segments.reduce((max, segment) => Math.max(max, (segment.column || 0) + 1), 1);
			const plans = baselinesByResource.get(row.resource.id);
			const laneByEvent = new Map(segments.map((segment) => [segment.occurrence.eventId, segment.column || 0]));
			const baselines = (plans || []).flatMap((plan) => {
				const known = laneByEvent.get(plan.event.id);
				const free = known === undefined && mode !== "single" && segments.length > 0
					? lowestFreeLane(segments, plan.baseline.start.getTime(), plan.baseline.end.getTime())
					: 0;

				if(known === undefined && free >= laneCount) {
					return [];
				}

				return [{
					event: plan.event,
					baseline: plan.baseline,
					startMin: Math.max(minutes(plan.baseline.start.getTime()), 0),
					endMin: Math.min(minutes(plan.baseline.end.getTime()), totalMin),
					lane: known === undefined ? free : known,
					variance: getBaselineVariance(plan.event) || "on-time"
				}];
			});
			const from = segments.reduce((acc, segment) => Math.min(acc, (segment.startMin || 0) / totalMin), Infinity);
			const to = segments.reduce((acc, segment) => Math.max(acc, (segment.endMin || 0) / totalMin), -Infinity);
			const summary = (() => {
				if(!row.isGroup || segments.length > 0 || !cfg.summaryBars) {
					return null;
				}

				const envelope = (descendantIds().get(row.resource.id) || []).reduce((acc, id) => {
					const env = envelopes.get(id);

					return env ? { from: Math.min(acc.from, env.fromMin / totalMin), to: Math.max(acc.to, env.toMin / totalMin) } : acc;
				}, { from: Infinity, to: -Infinity });

				if(!(envelope.to > envelope.from)) {
					return null;
				}

				const progress = subtreeProgress().get(row.resource.id);

				return { from: envelope.from, to: envelope.to, progress: progress === undefined ? null : progress };
			})();
			const rowBaseline = (() => {
				const plan = cfg.baselineBars ? resolveEventBaseline(row.resource) : null;

				if(!plan) {
					return null;
				}

				const planStartMs = plan.start.getTime();
				const planEndMs = plan.end.getTime();
				const planVisible = plan.milestone ? planStartMs >= startMs && planStartMs <= endMs : planStartMs < endMs && planEndMs > startMs;

				if(!planVisible) {
					return null;
				}

				const ids = row.isGroup ? [row.resource.id].concat(descendantIds().get(row.resource.id) || []) : [row.resource.id];
				const latest = ids.reduce((acc, id) => {
					const end = latestEndByResource.get(id);

					return end !== undefined && (acc === undefined || end > acc) ? end : acc;
				}, undefined);
				const variance = latest === undefined ? null : (latest > planEndMs ? "late" : (latest < planEndMs ? "early" : "on-time"));

				return { baseline: plan, startMin: Math.max(minutes(planStartMs), 0), endMin: Math.min(minutes(planEndMs), totalMin), variance };
			})();
			const layout = rowLayoutRem(laneCount, m);
			const extent = segments.length > 0
				? {
					from,
					to,
					color: segments[0].occurrence.event.color,
					label: segments.length === 1 ? segments[0].occurrence.event.title : resolved.i18n.labels.events(segments.length),
					startMs: Math.min(...segments.map((s) => s.occurrence.start.getTime()))
				}
				: (summary ? { from: summary.from, to: summary.to, label: row.resource.title, startMs: startMs + summary.from * (endMs - startMs) } : null);

			return [row.resource.id, {
				segments,
				laneCount,
				baselines,
				rowBaseline,
				draftLane: null,
				scheduleMode: mode,
				heightRem: layout.heightRem,
				laneOffsetRem: layout.laneOffsetRem,
				bandRem: m.laneHeight + layout.laneOffsetRem * 2,
				extent,
				summary
			}];
		}));

		lanes.memory = nextLanes;

		return map;
	});

	const rowBars = memo(() => {
		const base = baseRowBars();
		const draft = draftLayout();
		const entry = draft ? base.get(draft.resourceId) : null;

		if(!entry) {
			return base;
		}

		const next = new Map(base);

		if(entry.scheduleMode === "single") {
			next.set(draft.resourceId, Object.assign({}, entry, { draftLane: 0 }));

			return next;
		}

		const draftLane = lowestFreeLane(entry.segments, draft.startMs, draft.endMs);

		next.set(draft.resourceId, Object.assign({}, entry, {
			draftLane,
			heightRem: rowLayoutRem(Math.max(entry.laneCount, draftLane + 1), metrics()).heightRem
		}));

		return next;
	});

	const dependencySourceIds = memo(() => (config().dependencyLines
		? new Set(allEvents().flatMap((event) => event.dependencies || []))
		: new Set()));

	const dependencyEdges = memo(() => {
		const none = { edges: [], totalRem: 0 };

		if(!config().dependencyLines) {
			return none;
		}

		const totalMin = (rangeEndMs() - rangeStartMs()) / 60000;

		if(totalMin <= 0) {
			return none;
		}

		const m = metrics();
		const width = trackRemWidth();
		const anchors = new Map();
		const pending = [];
		const totalRem = rows().reduce((topRem, row) => {
			const bars = rowBars().get(row.resource.id);

			(bars ? bars.segments : []).forEach((segment) => {
				const occ = segment.occurrence;

				if(occ.isRecurring) {
					return;
				}

				const y = topRem + laneTopRem(bars.laneOffsetRem, segment.column || 0, m.laneHeight, m.laneGap) + m.laneHeight / 2;

				anchors.set(occ.eventId, { endX: ((segment.endMin || 0) / totalMin) * width, y });

				if(occ.event.dependencies && occ.event.dependencies.length) {
					pending.push({ id: occ.eventId, dependencies: occ.event.dependencies, startX: ((segment.startMin || 0) / totalMin) * width, y });
				}
			});

			return topRem + (bars ? bars.heightRem : m.minRow);
		}, 0);

		if(pending.length === 0) {
			return none;
		}

		const edges = pending.flatMap((item) => item.dependencies
			.filter((depId) => depId !== item.id && anchors.has(depId))
			.map((depId) => {
				const from = anchors.get(depId);

				return { key: `${depId}->${item.id}`, fromId: depId, toId: item.id, fromX: from.endX, fromY: from.y, toX: item.startX, toY: item.y };
			}));

		return { edges, totalRem };
	});

	const showCreateTask = () => config().displayCreateTaskHint && Boolean(settings().onCreateTask) &&
		(settings().canCreateTask ? settings().canCreateTask({ parentId: null }) : true);

	// ----- split panes -----
	const clampTree = (width) => Math.min(Math.max(width, treeConfig().minWidth), treeConfig().maxWidth);
	const clampContainer = (width, container) => {
		if(container <= 0) {
			return width;
		}

		const ceiling = container - metrics().minTimelineWidth - 1;
		const floor = Math.min(treeConfig().minWidth, Math.max(ceiling, 0));

		return Math.max(Math.min(width, ceiling), Math.min(floor, container - 1));
	};
	const clampedTreeWidth = () => clampContainer(clampTree(ui.treeWidth), ui.containerWidth);
	const live = { treeWidth: null };

	onChange(() => [zoom(), scale(), rangeKey(), clampedTreeWidth(), rows().length].join("|"), () => cancelActiveGanttGestures());
	onDispose(() => cancelActiveGanttGestures());

	const selectedRows = () => config().selectedRows || ui.selected.v;
	const toggleRowSelected = (id, checked) => untracked(() => {
		const current = selectedRows();
		const next = checked ? current.filter((rowId) => rowId !== id).concat([id]) : current.filter((rowId) => rowId !== id);

		if(config().selectedRows === undefined) {
			ui.selected = box(next);
		}

		if(config().onSelectedRowsChange) {
			config().onSelectedRowsChange(next);
		}
	});
	const onToggleRow = (row) => untracked(() => {
		const current = collapsedIds();
		const next = current.includes(row.resource.id) ? current.filter((id) => id !== row.resource.id) : current.concat([row.resource.id]);

		if(config().collapsedGroups === undefined) {
			ui.collapsed = box(next);
		}

		if(config().onCollapsedGroupsChange) {
			config().onCollapsedGroupsChange(next);
		}
	});

	const reorderEnabled = () => Boolean(settings().onResourceReorder);
	const customScrollbars = () => config().scrollbars !== "native";
	const gridLines = () => resolveTimelineLines(config().timelineLines);
	const offDayClassName = () => (typeof config().offDays === "object" && config().offDays.className) || "bg-muted/40";
	const offDayBodyClassName = () => (typeof config().offDays === "object" && config().offDays.className) || OFF_DAY_BODY;
	const lineClass = () => (gridLines().vertical === "dashed" ? DASHED_LINE : "bg-border");

	const refs = { body: null, treePane: null, timelinePane: null, treeRows: null };

	// ----- tree rows -----
	const beginRowReorder = (e, dragRow) => untracked(() => {
		const resolved = settings();
		const currentRows = rows();

		if(e.button !== 0 || !resolved.onResourceReorder) {
			return;
		}

		e.preventDefault();
		e.stopPropagation();

		const container = refs.treeRows;
		const pane = refs.treePane;
		const rowEls = Array.from(container.querySelectorAll("[data-slot=gantt-row-group]"));
		const pointerId = e.pointerId;
		const rowEl = e.currentTarget.closest("[data-slot=gantt-row-group]");
		const overlay = document.createElement("div");
		const ganttRoot = pane.closest("[data-slot=gantt]");
		const drag = { current: null, lastBoundary: -1 };

		document.body.style.cursor = "grabbing";
		document.body.style.userSelect = "none";
		overlay.setAttribute("data-slot", "gantt-drag-overlay");
		overlay.className = "bg-background pointer-events-none fixed overflow-hidden opacity-95";
		overlay.style.zIndex = "100";

		if(ganttRoot) {
			const rootStyle = getComputedStyle(ganttRoot);

			overlay.style.fontSize = rootStyle.fontSize;
			overlay.style.lineHeight = rootStyle.lineHeight;
			overlay.style.fontFamily = rootStyle.fontFamily;
			overlay.style.letterSpacing = rootStyle.letterSpacing;
			overlay.style.direction = rootStyle.direction;
		}

		if(rowEl) {
			const rowRect = rowEl.getBoundingClientRect();
			const clone = rowEl.cloneNode(true);

			overlay.style.width = `${rowRect.width}px`;
			overlay.style.height = `${rowRect.height}px`;
			clone.removeAttribute("data-gantt-row-id");
			clone.classList.remove("border-b");
			clone.style.height = "100%";
			overlay.appendChild(clone);
		}

		document.body.appendChild(overlay);

		const grabRect = rowEl ? rowEl.getBoundingClientRect() : null;
		const grabDY = grabRect ? e.clientY - grabRect.top : 8;
		const paneRect = pane.getBoundingClientRect();
		const lockedX = grabRect ? grabRect.left : paneRect.left;
		const rowH = grabRect ? grabRect.height : 40;
		const rects = rowEls.map((node) => node.getBoundingClientRect());
		const place = (y) => {
			overlay.style.left = `${lockedX}px`;
			overlay.style.top = `${Math.min(Math.max(y - grabDY, paneRect.top), paneRect.bottom - rowH)}px`;
		};

		place(e.clientY);

		const propose = (boundary) => {
			const below = currentRows[boundary];
			const last = currentRows[currentRows.length - 1];
			const parentId = below ? below.parentId : (last ? last.parentId : null);
			const index = currentRows.slice(0, boundary).filter((row) => row.parentId === parentId && row.resource.id !== dragRow.resource.id).length;
			const next = reorderResources(resolved.resources, dragRow.resource.id, parentId, index);
			const proposal = next ? { resourceId: dragRow.resource.id, parentId, index, resources: next } : null;
			const valid = Boolean(proposal) && (resolved.canReorderResource ? resolved.canReorderResource(proposal) : true);
			const top = boundary < rects.length
				? rects[boundary].top - paneRect.top
				: (rects.length ? rects[rects.length - 1].bottom : paneRect.top) - paneRect.top;

			return { resourceId: dragRow.resource.id, top, valid, proposal };
		};
		const onMove = (ev) => {
			if(ev.pointerId !== pointerId) {
				return;
			}

			place(ev.clientY);

			const found = rects.findIndex((rect) => ev.clientY < rect.top + rect.height / 2);
			const boundary = found < 0 ? rects.length : found;

			if(boundary === drag.lastBoundary) {
				return;
			}

			drag.lastBoundary = boundary;

			const nextState = propose(boundary);

			if(drag.current && drag.current.top === nextState.top && drag.current.valid === nextState.valid) {
				return;
			}

			drag.current = nextState;
			document.body.style.cursor = nextState.valid ? "grabbing" : "not-allowed";
			ui.reorder = box(nextState);
		};
		const finish = (commit) => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onUp);
			window.removeEventListener("pointercancel", onCancelEvent);
			window.removeEventListener("keydown", onKey);
			overlay.remove();
			document.body.style.cursor = "";
			document.body.style.userSelect = "";

			const current = drag.current;

			if(commit && current && current.proposal && !current.valid) {
				if(resolved.onResourceReorderReject) {
					resolved.onResourceReorderReject(current.proposal);
				}
			} else if(commit && current && current.valid && current.proposal) {
				resolved.onResourceReorder(current.proposal);

				const announcer = ganttRoot ? ganttRoot.querySelector("[data-slot=gantt-announcer]") : null;

				if(announcer) {
					announcer.textContent = `${dragRow.resource.title}: ${resolved.i18n.labels.reorder}`;
				}
			}

			ui.reorder = box(null);
		};
		const onUp = (ev) => {
			if(ev.pointerId === pointerId) {
				finish(true);
			}
		};
		const onCancelEvent = (ev) => {
			if(ev.pointerId === pointerId) {
				finish(false);
			}
		};
		const onKey = (ev) => {
			if(ev.key === "Escape") {
				finish(false);
			}
		};

		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onUp);
		window.addEventListener("pointercancel", onCancelEvent);
		window.addEventListener("keydown", onKey);
	});

	const rowCheckbox = (row) => {
		const checked = () => selectedRows().includes(row().resource.id);
		const toggle = () => toggleRowSelected(untracked(row).resource.id, !untracked(checked));
		const node = el("span", {
			role: "checkbox",
			id: uid("gantt-check"),
			tabindex: "0",
			"data-slot": "gantt-row-checkbox",
			"aria-checked": () => String(checked()),
			"aria-label": () => row().resource.title,
			"data-checked": () => present(checked()),
			"data-unchecked": () => present(!checked()),
			class: () => cn(CHECKBOX_CLASS, "size-3.5 opacity-0 transition-opacity group-hover/gantt-row:opacity-100 group-data-hover/gantt-row:opacity-100 focus-visible:opacity-100", checked() && "opacity-100"),
			onclick: toggle,
			onkeydown: (event) => {
				if(event.key === " ") {
					event.preventDefault();
					toggle();
				}
			}
		}, when(checked, () => el("span", {
			"data-slot": "checkbox-indicator",
			"data-checked": "",
			class: "grid place-content-center text-current transition-none [&>svg]:size-3.5"
		}, CheckIcon())));

		return [node, el("input", {
			type: "checkbox",
			"aria-hidden": "true",
			tabindex: "-1",
			id: uid("gantt-check-input"),
			checked,
			style: { position: "absolute", pointerEvents: "none", opacity: "0", margin: "0", width: "1px", height: "1px", overflow: "hidden", whiteSpace: "nowrap" }
		})];
	};

	const treeRow = (item) => {
		const row = () => item.box.v;
		const bars = () => rowBars().get(row().resource.id);
		const heightRem = () => (bars() ? bars().heightRem : metrics().minRow);
		const bandRem = () => (bars() ? bars().bandRem : metrics().minRow);
		const selected = () => selectedRows().includes(row().resource.id);
		const ctx = () => ({ resource: row().resource, depth: row().depth, isGroup: row().isGroup, collapsed: row().collapsed });
		const alignStart = () => (config().rowAlign || DEFAULT_ROW_ALIGN) === "start";
		const chromeClick = (handler) => (e) => {
			const resolved = untracked(settings);

			if(!resolved[handler] || e.target.closest("button, [role=checkbox]")) {
				return;
			}

			resolved[handler](untracked(ctx), e);
		};
		const toggle = Button({
			variant: "ghost",
			size: "icon-xs",
			"aria-expanded": () => String(!row().collapsed),
			"aria-label": () => row().resource.title,
			class: () => cn("size-5! aria-expanded:bg-transparent!", row().collapsed
				? "text-foreground"
				: "text-muted-foreground aria-expanded:text-muted-foreground! hover:text-foreground!"),
			onclick: () => onToggleRow(untracked(row))
		}, ChevronRightIcon({ class: () => cn("size-3.5 transition-transform", !row().collapsed && "rotate-90"), "aria-hidden": "true" }));

		const rowNode = el("div", {
			"data-slot": "gantt-row-group",
			"data-gantt-row-id": () => row().resource.id,
			"data-selected": () => present(selected()),
			class: () => cn("group/gantt-row data-hover:bg-muted/40 data-selected:bg-primary/5 data-selected:data-hover:bg-primary/5 flex border-b",
				ui.reorder.v && ui.reorder.v.resourceId === row().resource.id && "opacity-50"),
			style: () => ({ height: `${heightRem()}rem` }),
			onclick: chromeClick("onResourceClick"),
			ondblclick: chromeClick("onResourceDoubleClick")
		}, el("div", { class: "flex h-full w-full min-w-0" },
			el("div", {
				"data-slot": "gantt-tree-cell",
				class: () => cn("flex shrink-0 ps-3 pe-3", alignStart() ? "items-start" : "items-center", row().isGroup && "font-medium"),
				style: () => ({ width: `${treeConfig().nameColumnWidth}px` })
			}, el("div", { class: "flex w-full min-w-0 items-center", style: () => ({ height: `${bandRem()}rem` }) },
				when(reorderEnabled, () => el("button", {
					type: "button",
					"data-slot": "gantt-row-grip",
					"aria-label": () => settings().i18n.labels.reorder,
					class: "text-muted-foreground/60 hover:text-foreground -ms-1.5 me-1.5 flex w-3.5 shrink-0 cursor-grab touch-none items-center justify-center opacity-0 group-hover/gantt-row:opacity-100 group-data-hover/gantt-row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
					onpointerdown: (e) => beginRowReorder(e, untracked(row)),
					onclick: (e) => e.stopPropagation()
				}, GripVerticalIcon({ class: "size-3", "aria-hidden": "true" }))),
				el("span", { "aria-hidden": "true", class: "shrink-0", style: () => ({ width: `${row().depth * 0.875}rem` }) }),
				el("span", { class: "me-1 flex w-5 shrink-0 items-center justify-start" },
					when(() => row().isGroup, () => toggle, () => when(() => config().rowCheckboxes, () => rowCheckbox(row)))),
				() => {
					const custom = config().renderResourceLabel ? config().renderResourceLabel(ctx()) : undefined;

					return custom === undefined || custom === null ? el("span", { class: "truncate" }, row().resource.title) : custom;
				})),
			() => columns().map((column) => el("div", {
				"data-slot": "gantt-tree-column-cell",
				"data-column": column.id,
				class: cn("flex shrink-0 px-2", alignStart() ? "items-start" : "items-center", column.className),
				style: { width: `${column.width === undefined ? DEFAULT_COLUMN_WIDTH : column.width}px` }
			}, el("div", {
				class: cn("flex w-full min-w-0 items-center", column.align === "center" && "justify-center", column.align === "end" && "justify-end"),
				style: () => ({ height: `${bandRem()}rem` })
			}, column.render ? column.render(ctx()) : null))),
			el("div", { class: "min-w-0 flex-1" })));

		const menu = untracked(() => (config().renderResourceMenu ? config().renderResourceMenu(ctx()) : null));

		if(!menu) {
			return rowNode;
		}

		return ContextMenu(ContextMenuTrigger(rowNode), ContextMenuContent({ "data-slot": "gantt-resource-menu", class: "min-w-44" }, menu));
	};

	const rowItems = () => rows().map((row, index) => ({ key: row.resource.id, box: box(row), index }));

	const namePaddingStart = () => (reorderEnabled() ? "3.125rem" : "2.25rem");

	const treeRowsNode = el("div", { class: "flex flex-col" },
		list(rowItems, (item) => item.key, treeRow),
		when(showCreateTask, () => el("button", {
			type: "button",
			"data-slot": "gantt-create-task",
			class: "text-muted-foreground hover:text-foreground hover:bg-muted/40 flex h-10 w-full shrink-0 items-center border-b ps-3 pe-3",
			onclick: () => {
				const resolved = untracked(settings);

				resolved.onCreateTask({ parentId: null, index: resolved.resources.length });
			}
		}, el("span", { class: "flex h-full w-full items-center" },
			when(reorderEnabled, () => el("span", { "aria-hidden": "true", class: "w-3.5 shrink-0" })),
			el("span", { class: "me-1 flex w-5 shrink-0 items-center justify-center" }, PlusIcon({ class: "size-3.5", "aria-hidden": "true" })),
			el("span", {}, () => settings().i18n.labels.addTask)))));

	refs.treeRows = treeRowsNode;

	const treeContent = el("div", { class: () => cn("flex min-h-full w-max min-w-full flex-col", customScrollbars() && "pb-2.5") },
		el("div", {
			"data-slot": "gantt-tree-header",
			class: "bg-background sticky top-0 z-30 box-content h-16 shrink-0 border-b border-b-transparent"
		}, el("div", { class: "flex h-8 border-b" },
			el("div", { class: "flex h-full min-w-0 flex-1" },
				el("div", {
					class: "flex h-full shrink-0 items-center",
					style: () => ({ width: `${treeConfig().nameColumnWidth}px`, paddingInlineStart: namePaddingStart() })
				}, el("span", { class: "text-muted-foreground truncate font-medium" }, () => settings().i18n.labels.resources)),
				() => columns().map((column) => el("div", {
					"data-slot": "gantt-column-header",
					"data-column": column.id,
					class: cn("text-muted-foreground flex h-full shrink-0 items-center px-2 font-medium",
						column.align === "center" && "justify-center",
						column.align === "end" && "justify-end",
						column.className),
					style: { width: `${column.width === undefined ? DEFAULT_COLUMN_WIDTH : column.width}px` }
				}, el("span", { class: "truncate" }, column.title === undefined ? column.id : column.title))),
				el("div", { class: "min-w-0 flex-1" })),
			when(() => config().columnsMenu, (menuNode) => el("div", {
				"data-slot": "gantt-columns-menu",
				class: "bg-background before:from-background sticky end-0 z-10 flex h-full shrink-0 items-center ps-1.5 pe-2.5 before:pointer-events-none before:absolute before:inset-y-0 before:-start-5 before:w-5 before:bg-linear-to-l before:to-transparent rtl:before:bg-linear-to-r"
			}, menuNode)))),
		treeRowsNode);

	// ----- timeline -----
	const isPanning = () => ui.panning;

	const beginHeaderPan = (e) => {
		if(e.button !== 0) {
			return;
		}

		const viewport = getPaneViewport(refs.timelinePane);

		if(!viewport) {
			return;
		}

		const pointerId = e.pointerId;
		const startX = e.clientX;
		const startLeft = viewport.scrollLeft;
		const pan = { active: false };
		const onMove = (ev) => {
			if(ev.pointerId !== pointerId) {
				return;
			}

			const dx = ev.clientX - startX;

			if(!pan.active && Math.abs(dx) < 4) {
				return;
			}

			if(!pan.active) {
				markGestureEnd();
				ui.panning = true;
			}

			pan.active = true;
			scrolling.lastUserScroll = performance.now();
			document.body.style.cursor = "grabbing";
			document.body.style.userSelect = "none";
			viewport.scrollLeft = startLeft - dx;
		};
		const finish = (ev) => {
			if(ev && ev.pointerId !== pointerId) {
				return;
			}

			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", finish);
			window.removeEventListener("pointercancel", finish);
			document.body.style.cursor = "";
			document.body.style.userSelect = "";

			if(pan.active) {
				ui.panning = false;
			}
		};

		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", finish);
		window.addEventListener("pointercancel", finish);
	};

	const nowFraction = () => {
		const ms = ui.now;

		if(ms < rangeStartMs() || ms >= rangeEndMs()) {
			return null;
		}

		return (ms - rangeStartMs()) / (rangeEndMs() - rangeStartMs());
	};

	const header = el("div", {
		"data-slot": "gantt-timeline-header",
		class: "bg-background sticky top-0 z-30 shrink-0 border-b",
		style: () => ({ minWidth: trackWidth() }),
		onpointerdown: beginHeaderPan
	},
	el("div", { class: "relative h-8 border-b" },
		el("div", { class: "flex h-full" }, () => unitModel().groups.map((group) => el("div", {
			"data-slot": "gantt-axis-group",
			class: "text-muted-foreground flex min-w-0 items-center ps-3 pe-2",
			style: { flex: `${group.span} 0 0px` }
		}, el("span", { "data-slot": "gantt-axis-group-label", class: "sticky start-3 max-w-full truncate" }, group.label)))),
		() => groupBoundaries().map((fraction) => el("span", {
			"aria-hidden": "true",
			class: "bg-border absolute inset-y-0 w-px",
			style: { insetInlineStart: `calc(${fraction * 100}% - 1px)` }
		}))),
	el("div", {
		"data-gantt-axis": "",
		"data-gantt-range-start": () => String(rangeStartMs()),
		"data-gantt-range-end": () => String(rangeEndMs()),
		"data-gantt-snap": () => String(snapMin()),
		class: "relative h-8"
	},
	el("div", { "aria-hidden": "true", class: "absolute inset-0" }, () => unitFractions().filter((entry) => entry.unit.isOff).map((entry) => el("span", {
		class: cn("absolute inset-y-0", offDayClassName()),
		style: { insetInlineStart: pct(entry.start), width: pct(entry.width) }
	}))),
	el("div", { class: "flex h-full" }, () => unitModel().units.map((unit) => el("div", {
		"data-today": flag(unit.isToday),
		"data-off": flag(unit.isOff),
		class: cn("flex min-w-0 items-center justify-center truncate px-1.5 text-center", "text-muted-foreground", unit.isToday && "text-primary font-medium"),
		style: { flex: `${unit.weight} 0 0px` }
	}, unit.isToday ? el("span", { class: "bg-primary/10 truncate rounded-full px-1.5 py-px" }, unit.label) : unit.label))),
	() => (!uniform() || gridLines().vertical !== null ? unitFractions().slice(1).map((entry) => el("span", {
		"aria-hidden": "true",
		"data-slot": "gantt-grid-line",
		"data-axis": "vertical",
		class: cn("absolute inset-y-0 w-px", lineClass()),
		style: { insetInlineStart: `calc(${entry.start * 100}% - 1px)` }
	})) : null),
	() => (config().nowIndicator && nowFraction() !== null ? el("span", {
		"aria-hidden": "true",
		"data-slot": "gantt-now-dot",
		class: "bg-destructive absolute -bottom-0.75 z-10 size-1.5 -translate-x-1/2 rounded-full",
		style: { insetInlineStart: pct(nowFraction()) }
	}) : null)));

	const backdrop = el("div", {
		"aria-hidden": "true",
		"data-slot": "gantt-timeline-backdrop",
		class: "pointer-events-none absolute inset-0"
	},
	() => unitFractions().map((entry) => el("span", { class: "contents" },
		entry.unit.isOff ? el("span", {
			"data-off": "",
			// joined, not cn(): the gradient is a background IMAGE, which the
			// built-in merge would treat as a conflicting bg color
			class: `absolute inset-y-0 ${offDayBodyClassName()}`,
			style: { insetInlineStart: pct(entry.start), width: pct(entry.width) }
		}) : null,
		entry.unit.isToday && scale() !== "day" ? el("span", {
			"data-today": "",
			class: "bg-primary/5 absolute inset-y-0",
			style: { insetInlineStart: pct(entry.start), width: pct(entry.width) }
		}) : null)),
	() => (gridLines().vertical !== null ? unitFractions().slice(1).map((entry) => el("span", {
		"data-slot": "gantt-grid-line",
		"data-axis": "vertical",
		class: cn("absolute inset-y-0 w-px", lineClass()),
		style: { insetInlineStart: `calc(${entry.start * 100}% - 1px)` }
	})) : null),
	() => (config().nowIndicator && nowFraction() !== null ? el("div", {
		"data-slot": "gantt-now-indicator",
		class: "from-destructive/80 via-destructive/45 to-destructive/15 absolute inset-y-0 z-10 w-px bg-linear-to-b",
		style: { insetInlineStart: pct(nowFraction()) }
	}) : null));

	const dependencyLayer = () => {
		const { edges, totalRem } = dependencyEdges();

		if(edges.length === 0) {
			return null;
		}

		const m = metrics();
		const startMs = rangeStartMs();
		const totalMin = (rangeEndMs() - startMs) / 60000;
		const width = trackRemWidth();
		const drag = st().drag;
		const dragLink = drag ? { eventId: drag.occurrence.eventId, startMs: drag.proposedStart.getTime(), endMs: drag.proposedEnd.getTime() } : null;
		const liveX = (ms) => (Math.min(Math.max((ms - startMs) / 60000, 0), totalMin) / totalMin) * width;
		const route = { clearance: 0.625, laneStep: m.laneHeight / 2 + m.laneGap, arrowSize: 0.375 };
		const bundles = new Map();
		const broken = [];

		edges.forEach((edge) => {
			const fromDragged = dragLink !== null && edge.fromId === dragLink.eventId;
			const toDragged = dragLink !== null && edge.toId === dragLink.eventId;
			const from = { x: fromDragged ? liveX(dragLink.endMs) : edge.fromX, y: edge.fromY };
			const to = { x: toDragged ? liveX(dragLink.startMs) : edge.toX, y: edge.toY };

			if(from.x > to.x) {
				broken.push({ key: edge.key, dragged: fromDragged || toDragged, geometry: buildDependencyPath(from, to, route) });

				return;
			}

			const bundle = bundles.get(edge.toId);

			if(bundle) {
				bundle.from.push(from);
				bundle.dragged = bundle.dragged || fromDragged || toDragged;
			} else {
				bundles.set(edge.toId, { to, from: [from], dragged: fromDragged || toDragged });
			}
		});

		const renderLink = (geometry, dragged, violated) => el("g", {
			"data-slot": "gantt-dependency",
			"data-dragging": flag(dragged),
			"data-violated": flag(violated),
			class: cn(violated && "text-destructive", dragged && "opacity-50") || null
		},
		el("path", {
			d: geometry.line,
			fill: "none",
			stroke: "currentColor",
			"stroke-width": "1.5",
			"stroke-dasharray": violated ? "4 3" : null,
			"vector-effect": "non-scaling-stroke"
		}),
		el("path", { d: geometry.arrow, fill: "currentColor" }));
		const layerClassName = "text-muted-foreground/70 pointer-events-none absolute start-0 top-0 w-full overflow-visible rtl:-scale-x-100";
		const layer = (extra, links) => el("svg", {
			"aria-hidden": "true",
			"data-slot": "gantt-dependencies",
			style: `height: ${totalRem}rem`,
			viewBox: `0 0 ${width} ${totalRem}`,
			preserveAspectRatio: "none",
			class: cn(layerClassName, extra, config().classNames && config().classNames.dependencies)
		}, ...links);

		return [
			layer(null, Array.from(bundles.values()).map((bundle) => renderLink(buildDependencyPath(bundle.from, bundle.to, route), bundle.dragged, false))),
			broken.length > 0 ? layer("z-20", broken.map((link) => renderLink(link.geometry, link.dragged, true))) : null
		];
	};

	const timelineRow = (item) => {
		const row = () => item.box.v;
		const rowIndex = () => item.index;
		const bars = () => rowBars().get(row().resource.id);
		const segments = () => (bars() ? bars().segments : []);
		const schedulable = () => !row().isGroup || config().parentScheduling;
		const m = () => metrics();
		const heightRem = () => (bars() ? bars().heightRem : m().minRow);
		const laneCount = () => (bars() ? bars().laneCount : 1);
		const singleTrack = () => resolveScheduleMode(row().resource, config().scheduleMode) === "single";
		const laneOffsetRem = () => (bars() ? bars().laneOffsetRem : (m().minRow - m().laneHeight) / 2);
		const local = state({ hint: box(null) });
		const hintStop = () => local.hint.v;
		const interacting = () => st().drag !== null || st().slotDraft !== null;
		const canSchedule = () => st().interactions.selectSlot;
		const hintFreeLane = () => (hintStop() ? lowestFreeLane(segments(), hintStop().ms, hintStop().endMs) : 0);
		const hintLane = () => (bars() && bars().scheduleMode === "single" ? 0 : hintFreeLane());
		const hintTopRem = () => Math.min(
			laneTopRem(laneOffsetRem(), hintLane(), m().laneHeight, m().laneGap) + m().laneHeight / 2,
			Math.max(heightRem() - m().laneHeight / 2, m().laneHeight / 2)
		);
		const hintVisible = () => hintStop() !== null && hintFreeLane() < laneCount() && !interacting() && !isPanning();
		const hintLabel = () => (config().dragCreate ? settings().i18n.labels.scheduleHintDrag : settings().i18n.labels.scheduleHint);
		const showHint = () => config().displayScheduleHint && schedulable() && canSchedule() && !isPanning() &&
			Boolean(settings().onSelectSlot || settings().onSlotClick);
		const fractionOf = (ms) => Math.min(Math.max((ms - rangeStartMs()) / (rangeEndMs() - rangeStartMs()), 0), 1);
		const dragTarget = () => {
			const drag = st().drag;

			if(!drag || drag.proposedResourceId !== row().resource.id) {
				return null;
			}

			return drag.valid ? "valid" : "invalid";
		};
		const ghost = () => {
			const drag = st().drag;

			if(!drag || drag.proposedResourceId !== row().resource.id) {
				return null;
			}

			return {
				from: fractionOf(drag.proposedStart.getTime()),
				to: fractionOf(drag.proposedEnd.getTime()),
				color: drag.occurrence.event.color,
				valid: drag.valid,
				title: drag.occurrence.event.title,
				kind: drag.kind,
				occurrenceKey: drag.occurrence.key,
				milestone: drag.proposedEnd.getTime() === drag.proposedStart.getTime()
			};
		};
		const draft = () => {
			const slotDraft = st().slotDraft;

			if(!slotDraft || slotDraft.resourceId !== row().resource.id) {
				return null;
			}

			const startMs = slotDraft.start.getTime();
			const endMs = slotDraft.end.getTime();

			return { from: fractionOf(startMs), to: fractionOf(endMs), startMs, endMs };
		};
		const draftLane = () => (bars() && bars().draftLane !== null ? bars().draftLane : 0);
		const draftTopRem = () => Math.min(laneTopRem(laneOffsetRem(), draftLane(), m().laneHeight, m().laneGap), Math.max(heightRem() - m().laneHeight, 0));
		const allowedAt = (stop) => stop !== null && (untracked(settings).canSelectSlot
			? untracked(settings).canSelectSlot({ start: new Date(stop.ms), end: new Date(Math.max(stop.endMs, stop.ms + 1)), allDay: false, resourceId: untracked(row).resource.id })
			: true);
		const createAt = (stop, e) => untracked(() => {
			const resolved = settings();

			if(resolved.onSlotClick) {
				resolved.onSlotClick({ date: new Date(stop.ms), allDay: false, resourceId: row().resource.id }, e);
			} else if(resolved.onSelectSlot) {
				resolved.onSelectSlot({ start: new Date(stop.ms), end: new Date(Math.max(stop.endMs, stop.ms + 1)), allDay: false, resourceId: row().resource.id });
			}
		});
		const setHint = (next) => {
			local.hint = box(next);
		};

		const segmentItems = () => segments().map((segment, index) => ({ key: segment.occurrence.key, box: box({ segment, index }) }));

		const segmentNode = (segItem) => {
			const seg = () => segItem.box.v.segment;
			const isMilestone = () => seg().occurrence.end.getTime() === seg().occurrence.start.getTime();
			const from = () => fractionOf(rangeStartMs() + (seg().startMin || 0) * 60000);
			const to = () => fractionOf(rangeStartMs() + (seg().endMin || 0) * 60000);
			const lane = () => seg().column || 0;
			const placement = () => {
				const barRemWidth = isMilestone() ? m().laneHeight : (to() - from()) * trackRemWidth();
				const wantsOutside = isMilestone() || config().barLabel === "outside" ||
					(config().barLabel === "auto" && barRemWidth < m().autoLabelMin);

				if(!wantsOutside) {
					return "inside";
				}

				if(to() <= 0.92) {
					return "after";
				}

				return from() >= 0.08 ? "before" : "inside";
			};
			const segDragKind = () => {
				const current = ghost();

				return current && current.occurrenceKey === seg().occurrence.key ? current.kind : null;
			};

			return el("div", {
				"data-drag-kind": segDragKind,
				"data-milestone": () => flag(isMilestone()),
				"data-lane": () => String(lane()),
				"data-lane-count": () => String(laneCount()),
				class: "group/gantt-seg pointer-events-auto absolute px-px data-[drag-kind=move]:opacity-0",
				style: () => ({
					insetInlineStart: isMilestone() ? milestoneInset(from(), m().laneHeight) : pct(from()),
					width: isMilestone() ? `${m().laneHeight}rem` : `${Math.max((to() - from()) * 100, 0.5)}%`,
					top: `${laneTopRem(laneOffsetRem(), lane(), m().laneHeight, m().laneGap)}rem`,
					height: `${m().laneHeight}rem`,
					zIndex: String(seg().occurrence.event.zIndex === undefined ? 10 + (singleTrack() ? segItem.box.v.index : lane()) : seg().occurrence.event.zIndex)
				})
			},
			ganttBar(gantt, { segment: seg, labelOutside: () => placement() !== "inside", rowTitle: () => row().resource.title, class: "h-full" }),
			() => (placement() !== "inside" ? el("span", {
				"data-slot": "gantt-bar-label",
				"data-placement": placement(),
				class: cn(
					"text-foreground pointer-events-none absolute top-1/2 z-10 max-w-60 -translate-y-1/2 truncate font-medium",
					"group-data-[drag-kind^=resize]/gantt-seg:opacity-0",
					placement() === "after"
						? (dependencySourceIds().has(seg().occurrence.eventId) ? "start-full ms-4" : "start-full ms-2")
						: "end-full me-2"
				)
			}, seg().occurrence.event.title) : null));
		};

		const rowBaselineNode = () => {
			const plan = bars() ? bars().rowBaseline : null;

			if(!plan) {
				return null;
			}

			const from = fractionOf(rangeStartMs() + plan.startMin * 60000);
			const to = fractionOf(rangeStartMs() + plan.endMin * 60000);
			const custom = config().renderRowBaseline
				? config().renderRowBaseline({ resource: row().resource, start: plan.baseline.start, end: plan.baseline.end, milestone: plan.baseline.milestone, variance: plan.variance })
				: null;

			return el("div", {
				"data-slot": "gantt-row-baseline",
				"data-milestone": flag(plan.baseline.milestone),
				"data-variance": plan.variance || null,
				"aria-hidden": "true",
				class: cn("absolute", plan.baseline.milestone ? "flex items-center justify-center" : "px-px", config().classNames && config().classNames.baseline),
				style: {
					"--gantt-event-color": row().resource.color || "var(--color-primary)",
					insetInlineStart: plan.baseline.milestone ? milestoneInset(from, m().laneHeight) : pct(from),
					width: plan.baseline.milestone ? `${m().laneHeight}rem` : `${Math.max((to - from) * 100, 0.5)}%`,
					top: `${laneOffsetRem()}rem`,
					height: `${laneBlockRem(laneCount(), m().laneHeight, m().laneGap)}rem`
				}
			}, custom || (plan.baseline.milestone
				? el("span", { class: "size-2.5 rotate-45 rounded-[2px] border border-(--gantt-event-color)/60 bg-(--gantt-event-color)/15" })
				: el("span", { class: "relative block h-full w-full rounded-sm border border-(--gantt-event-color)/25 bg-(--gantt-event-color)/6" })));
		};

		const baselineNodes = () => (bars() ? bars().baselines : []).map((plan) => {
			const from = fractionOf(rangeStartMs() + plan.startMin * 60000);
			const to = fractionOf(rangeStartMs() + plan.endMin * 60000);
			const custom = config().renderBaseline
				? config().renderBaseline({ event: plan.event, start: plan.baseline.start, end: plan.baseline.end, milestone: plan.baseline.milestone, variance: plan.variance })
				: null;

			return el("div", {
				"data-slot": "gantt-baseline",
				"data-milestone": flag(plan.baseline.milestone),
				"data-variance": plan.variance,
				"aria-hidden": "true",
				class: cn("absolute", plan.baseline.milestone ? "flex items-center justify-center" : "px-px", config().classNames && config().classNames.baseline),
				style: {
					"--gantt-event-color": plan.event.color || "var(--color-primary)",
					insetInlineStart: plan.baseline.milestone ? milestoneInset(from, m().laneHeight) : pct(from),
					width: plan.baseline.milestone ? `${m().laneHeight}rem` : `${Math.max((to - from) * 100, 0.5)}%`,
					top: `${laneTopRem(laneOffsetRem(), plan.lane, m().laneHeight, m().laneGap)}rem`,
					height: `${m().laneHeight}rem`
				}
			}, custom || (plan.baseline.milestone
				? el("span", { class: "size-2 rotate-45 rounded-[2px] border border-(--gantt-event-color)/60 bg-(--gantt-event-color)/15" })
				: el("span", { class: "relative block h-full w-full rounded-sm border border-(--gantt-event-color)/40 bg-(--gantt-event-color)/10" })));
		});

		const summaryNode = () => {
			const summary = bars() ? bars().summary : null;

			if(!summary || segments().length > 0) {
				return null;
			}

			const custom = config().renderSummary
				? config().renderSummary({
					resource: row().resource,
					start: new Date(rangeStartMs() + summary.from * (rangeEndMs() - rangeStartMs())),
					end: new Date(rangeStartMs() + summary.to * (rangeEndMs() - rangeStartMs())),
					progress: summary.progress
				})
				: null;

			return el("div", {
				"data-slot": "gantt-summary",
				"aria-hidden": "true",
				class: "pointer-events-none absolute top-1/2 -translate-y-1/2",
				style: { insetInlineStart: pct(summary.from), width: `${Math.max((summary.to - summary.from) * 100, 0.5)}%` }
			}, custom || [
				el("span", { "aria-hidden": "true", class: "bg-muted-foreground/50 absolute start-0 top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-full" }),
				el("span", { "aria-hidden": "true", class: "bg-muted-foreground/50 absolute end-0 top-1/2 h-3 w-0.5 -translate-y-1/2 rounded-full" }),
				el("div", { class: "bg-muted-foreground/20 relative h-1.5 overflow-hidden rounded-full" },
					summary.progress !== null ? el("div", {
						"data-slot": "gantt-summary-progress",
						class: "bg-muted-foreground/50 absolute inset-y-0 start-0 rounded-full",
						style: { width: `${summary.progress}%` }
					}) : null),
				summary.progress !== null
					? el("span", { class: "text-muted-foreground absolute start-full top-1/2 ms-2 -translate-y-1/2 whitespace-nowrap" }, String(summary.progress), "%")
					: null
			]);
		};

		const ghostNode = () => {
			const current = ghost();

			if(!current) {
				return null;
			}

			const ghostLane = (segments().find((segment) => segment.occurrence.key === current.occurrenceKey) || {}).column || 0;
			const ghostTop = laneTopRem(laneOffsetRem(), ghostLane, m().laneHeight, m().laneGap) + (m().laneHeight - m().ghostHeight) / 2;

			return el("div", {
				"data-slot": "gantt-drag-ghost",
				"data-kind": current.kind,
				"data-milestone": flag(current.milestone),
				"data-drop-invalid": flag(!current.valid),
				class: cn(
					"pointer-events-none absolute z-40 h-(--gantt-ghost-height) rounded-sm border border-dashed font-medium",
					!current.valid && "border-destructive bg-destructive/10 text-destructive",
					current.valid && current.kind === "move" && "border-(--gantt-event-color)/50 bg-(--gantt-event-color)/8",
					current.valid && current.kind !== "move" && "text-foreground border-(--gantt-event-color)/70 bg-(--gantt-event-color)/22",
					current.milestone && "flex items-center justify-center rounded-none border-0 bg-transparent"
				),
				style: {
					insetInlineStart: current.milestone ? milestoneInset(current.from, m().laneHeight) : pct(current.from),
					width: current.milestone ? `${m().laneHeight}rem` : `${Math.max((current.to - current.from) * 100, 0.5)}%`,
					top: `${ghostTop}rem`,
					"--gantt-ghost-height": `${m().ghostHeight}rem`,
					"--gantt-event-color": current.color || "var(--color-primary)"
				}
			},
			current.milestone ? el("span", {
				class: cn("size-2.5 rotate-45 rounded-[2px] border border-dashed", current.valid
					? "border-(--gantt-event-color)/70 bg-(--gantt-event-color)/10"
					: "border-destructive bg-destructive/10")
			}) : null,
			current.kind !== "move"
				? el("span", { class: "pointer-events-none absolute start-full top-1/2 ms-2 max-w-60 -translate-y-1/2 truncate whitespace-nowrap" }, current.title)
				: null);
		};

		const draftNode = () => {
			const current = draft();

			if(!current) {
				return null;
			}

			return el("div", {
				"data-slot": "gantt-slot-draft",
				"data-lane": String(draftLane()),
				class: "border-primary bg-background pointer-events-none absolute z-40 overflow-hidden rounded-sm border border-dashed",
				style: {
					insetInlineStart: pct(current.from),
					width: `${Math.max((current.to - current.from) * 100, 0.5)}%`,
					top: `${draftTopRem()}rem`,
					height: `${m().laneHeight}rem`
				}
			}, el("span", { "aria-hidden": "true", class: "bg-primary/15 absolute inset-0" }));
		};

		const draftLabelNode = () => {
			const current = draft();

			if(!current) {
				return null;
			}

			const label = settings().i18n.functions.formatEventTime(toZoned(new Date(current.startMs), timeZone()), toZoned(new Date(current.endMs), timeZone()), false, settings().locale);

			return el("div", {
				"data-slot": "gantt-slot-draft-label",
				class: "pointer-events-none absolute z-40",
				style: { insetInlineStart: pct(current.to), top: `${draftTopRem()}rem`, height: `${m().laneHeight}rem` }
			}, el("span", { class: "bg-foreground text-background absolute start-full top-1/2 ms-2 inline-flex w-max -translate-y-1/2 items-center rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap" },
				label,
				el("span", { "aria-hidden": "true", class: "bg-foreground absolute start-0 top-1/2 size-1.5 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1px]" })));
		};

		const hintNode = () => {
			const stop = hintStop();

			if(!hintVisible() || !stop) {
				return null;
			}

			const first = rowIndex() === 0;
			const custom = config().renderScheduleHint
				? config().renderScheduleHint({ start: new Date(stop.ms), end: new Date(Math.max(stop.endMs, stop.ms + 1)), resource: row().resource })
				: null;

			return el("div", {
				"data-slot": "gantt-schedule-hint",
				class: "pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2",
				style: { insetInlineStart: "var(--gantt-hint-x, 50%)", top: `${hintTopRem()}rem` }
			}, custom || [
				el("button", {
					type: "button",
					"data-slot": "gantt-schedule-hint-tile",
					"aria-label": hintLabel(),
					class: "border-primary ring-background/80 pointer-events-none block size-5 rounded-full border-2 bg-transparent ring-1",
					onpointerdown: (e) => {
						if(!untracked(config).dragCreate) {
							e.stopPropagation();
						}
					},
					onclick: (e) => {
						e.stopPropagation();

						if(wasRecentDrag()) {
							return;
						}

						createAt(stop, e);
						setHint(null);
					}
				}),
				el("span", {
					"data-slot": "gantt-schedule-hint-bubble",
					class: cn("bg-foreground text-background absolute start-1/2 inline-flex w-max -translate-x-1/2 items-center rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap", first ? "top-full mt-2" : "bottom-full mb-2")
				}, hintLabel(), el("span", {
					"aria-hidden": "true",
					class: cn("bg-foreground absolute start-1/2 size-2.5 -translate-x-1/2 rotate-45 rounded-[2px]", first ? "-top-1" : "-bottom-1")
				}))
			]);
		};

		return el("div", {
			"data-gantt-row": "",
			"data-gantt-resource": () => row().resource.id,
			"data-gantt-row-id": () => row().resource.id,
			"data-gantt-row-static": () => present(!schedulable()),
			"data-gantt-bar-min": () => (bars() && bars().extent ? String(bars().extent.from) : null),
			"data-gantt-bar-max": () => (bars() && bars().extent ? String(bars().extent.to) : null),
			"data-gantt-bar-color": () => (bars() && bars().extent && bars().extent.color) || null,
			"data-gantt-bar-label": () => (bars() && bars().extent ? bars().extent.label : null),
			"data-gantt-bar-start-ms": () => (bars() && bars().extent ? String(bars().extent.startMs) : null),
			"data-drop-target": dragTarget,
			"data-selected": () => present(selectedRows().includes(row().resource.id)),
			class: () => cn(
				"data-hover:bg-muted/30 data-selected:bg-primary/5 data-selected:data-hover:bg-primary/5 relative w-full min-w-0",
				hintVisible() && "cursor-crosshair",
				gridLines().horizontal !== null && "border-b",
				gridLines().horizontal === "dashed" && "border-dashed",
				dragTarget() === "valid" && "bg-muted/40",
				dragTarget() === "invalid" && "bg-destructive/10"
			),
			style: () => ({ height: `${heightRem()}rem`, minWidth: trackWidth() }),
			onpointerdown: (e) => untracked(() => {
				const onTrack = e.target === e.currentTarget || Boolean(e.target.closest && e.target.closest("[data-slot=gantt-schedule-hint]"));

				if(!(config().dragCreate && e.button === 0 && schedulable() && canSchedule() && onTrack && settings().onSelectSlot)) {
					return;
				}

				const stop = resolveHintStop(trackFraction(e.currentTarget, e.clientX));

				if(!allowedAt(stop)) {
					return;
				}

				e.stopPropagation();
				gestures.beginCreate(e);
			}),
			onpointermove: (e) => untracked(() => {
				if(!showHint() || e.pointerType !== "mouse" || interacting() || e.target !== e.currentTarget) {
					if(hintStop()) {
						setHint(null);
					}

					return;
				}

				const point = trackPoint(e.currentTarget, e.clientX);

				e.currentTarget.style.setProperty("--gantt-hint-x", `${point.offset}px`);

				const stop = resolveHintStop(point.fraction);
				const next = allowedAt(stop) ? stop : null;

				if((next && next.index) !== (hintStop() && hintStop().index)) {
					setHint(next);
				}
			}),
			onpointerleave: () => {
				if(untracked(hintStop)) {
					setHint(null);
				}
			},
			onclick: (e) => untracked(() => {
				if(!config().dragCreate || e.target !== e.currentTarget || !schedulable() || !canSchedule() || wasRecentDrag()) {
					return;
				}

				if(!settings().onSlotClick && !settings().onSelectSlot) {
					return;
				}

				const stop = resolveHintStop(trackFraction(e.currentTarget, e.clientX));

				if(!stop || !allowedAt(stop)) {
					return;
				}

				createAt(stop, e);
				setHint(null);
			})
		},
		el("div", { class: "pointer-events-none absolute inset-0", style: "content-visibility: auto" },
			rowBaselineNode,
			baselineNodes,
			list(segmentItems, (segItem) => segItem.key, segmentNode),
			summaryNode,
			ghostNode,
			draftNode),
		draftLabelNode,
		hintNode);
	};

	const timelineContent = el("div", { class: () => cn("flex min-h-full w-max min-w-full grow flex-col", customScrollbars() && "pb-2.5") },
		header,
		el("div", { class: "relative flex min-h-0 grow flex-col", onpointerdown: beginHeaderPan },
			backdrop,
			dependencyLayer,
			list(rowItems, (item) => item.key, timelineRow),
			when(() => rows().length === 0 && config().renderNoResources, () => el("div", {
				"data-slot": "gantt-no-resources",
				class: "text-muted-foreground flex grow items-center justify-center p-6 text-sm"
			}, config().renderNoResources())),
			when(showCreateTask, () => el("div", {
				"aria-hidden": "true",
				"data-slot": "gantt-create-task-spacer",
				class: "h-10 border-b",
				style: () => ({ minWidth: trackWidth() })
			}))));

	const horizontalScrollbar = () => ScrollBar({ orientation: "horizontal", class: "bg-background border-t-border! end-0! z-40 h-4! rounded-none py-1" });

	// Base UI's ScrollArea.Content: the scroll content's own box (role=presentation,
	// at least as wide as its content). qrp-shadcdn's ScrollArea wraps viewport
	// content in a `display: table` div; the gantt needs the content to size
	// against the viewport itself (min-h-full), so that wrapper steps aside.
	// TODO(qrp): a ScrollArea option for content that sizes against the viewport.
	const scrollContent = (classes, content) => el("div", { role: "presentation", class: classes, style: { minWidth: "fit-content" } }, content);
	const unwrapViewport = (area) => {
		const viewport = area.querySelector("[data-slot=scroll-area-viewport]");

		if(viewport && viewport.firstElementChild) {
			viewport.firstElementChild.style.display = "contents";
		}

		return area;
	};

	const treeArea = unwrapViewport(ScrollArea({ type: "auto", class: "h-full [&>[data-orientation=vertical]]:hidden" }, scrollContent(null, treeContent), horizontalScrollbar()));
	const timelineArea = unwrapViewport(ScrollArea({
		type: "auto",
		class: "h-full [&>[data-orientation=vertical]]:top-[65px]! [&>[data-orientation=vertical]]:bottom-4! [&>[data-orientation=vertical]]:h-auto!"
	}, scrollContent("flex min-h-full flex-col", timelineContent), horizontalScrollbar()));

	const rail = (slot) => el("div", {
		"aria-hidden": "true",
		"data-slot": slot,
		class: "bg-background border-t-border pointer-events-none absolute inset-x-0 bottom-0 h-4 border-t"
	});

	const treePane = el("div", {
		"data-slot": "gantt-tree-pane",
		class: "relative h-full shrink-0",
		style: () => ({ width: `${live.treeWidth === null ? clampedTreeWidth() : live.treeWidth}px` })
	},
	treeArea,
	when(customScrollbars, () => rail("gantt-tree-scrollbar-rail")),
	() => {
		const reorder = ui.reorder.v;

		return reorder ? el("div", {
			"data-slot": "gantt-reorder-indicator",
			"data-invalid": present(!reorder.valid),
			class: "pointer-events-none absolute inset-x-0 flex items-center",
			style: { top: `${reorder.top - 4}px`, zIndex: "110" }
		},
		el("span", { class: cn("ms-0.5 size-0 shrink-0 border-y-4 border-s-8 border-y-transparent", reorder.valid ? "border-s-primary" : "border-s-destructive") }),
		el("span", { class: cn("h-px min-w-0 flex-1", reorder.valid ? "bg-primary" : "bg-destructive") })) : null;
	});

	refs.treePane = treePane;

	const beginSplit = (e) => {
		if(e.button !== 0) {
			return;
		}

		e.preventDefault();

		const pointerId = e.pointerId;
		const startX = e.clientX;
		const startWidth = untracked(clampedTreeWidth);
		const splitter = e.currentTarget;
		const dir = getComputedStyle(splitter).direction === "rtl" ? -1 : 1;
		const drag = { width: startWidth };

		splitter.setAttribute("data-resizing", "");
		document.body.style.cursor = "col-resize";
		document.body.style.userSelect = "none";

		const onMove = (ev) => {
			if(ev.pointerId !== pointerId) {
				return;
			}

			drag.width = untracked(() => clampContainer(clampTree(startWidth + (ev.clientX - startX) * dir), refs.body ? refs.body.clientWidth : 0));
			live.treeWidth = drag.width;
			treePane.style.width = `${drag.width}px`;
		};
		const finish = (ev) => {
			if(ev && ev.pointerId !== pointerId) {
				return;
			}

			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", finish);
			window.removeEventListener("pointercancel", finish);
			splitter.removeAttribute("data-resizing");
			document.body.style.cursor = "";
			document.body.style.userSelect = "";
			live.treeWidth = null;

			if(drag.width !== startWidth) {
				ui.treeWidth = drag.width;

				if(untracked(treeConfig).onWidthChange) {
					untracked(treeConfig).onWidthChange(drag.width);
				}
			}
		};

		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", finish);
		window.addEventListener("pointercancel", finish);
	};

	const splitter = () => (treeConfig().resizable ? el("div", {
		role: "separator",
		"aria-orientation": "vertical",
		"aria-label": () => settings().i18n.labels.resizePanel,
		"aria-valuenow": () => String(Math.round(clampedTreeWidth())),
		"aria-valuemin": () => String(Math.round(Math.min(treeConfig().minWidth, clampedTreeWidth()))),
		"aria-valuemax": () => String(Math.round(Math.max(treeConfig().maxWidth, clampedTreeWidth()))),
		tabindex: "0",
		"data-slot": "gantt-splitter",
		class: cn(
			"group/gantt-splitter bg-border hover:bg-primary/60 data-resizing:bg-primary relative z-30 w-px shrink-0 cursor-col-resize touch-none outline-none",
			"focus-visible:ring-ring/50 focus-visible:ring-2",
			"after:absolute after:inset-y-0 after:-start-1 after:-end-1"
		),
		onpointerdown: beginSplit,
		ondblclick: () => untracked(() => {
			ui.treeWidth = treeConfig().width;

			if(treeConfig().onWidthChange) {
				treeConfig().onWidthChange(treeConfig().width);
			}
		}),
		onkeydown: (e) => untracked(() => {
			if(e.key !== "ArrowLeft" && e.key !== "ArrowRight") {
				return;
			}

			e.preventDefault();

			const dir = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
			const next = clampTree(clampedTreeWidth() + (e.key === "ArrowLeft" ? -16 : 16) * dir);

			ui.treeWidth = next;

			if(treeConfig().onWidthChange) {
				treeConfig().onWidthChange(next);
			}
		})
	}, el("span", {
		"aria-hidden": "true",
		"data-slot": "gantt-splitter-grip",
		class: "bg-primary/60 group-data-resizing/gantt-splitter:bg-primary absolute top-1/2 left-1/2 h-6 w-0.75 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 transition-opacity duration-150 group-hover/gantt-splitter:opacity-100 group-focus-visible/gantt-splitter:opacity-100 group-data-resizing/gantt-splitter:opacity-100"
	})) : el("div", { "aria-hidden": "true", class: "bg-border w-px shrink-0" }));

	// ----- scroll position: centering, infinite growth, re-seat -----
	const scrolling = {
		manage: { key: "", buffered: false, userTook: false },
		pendingRestore: null,
		extendLock: false,
		lastUserScroll: 0,
		fineCenter: null,
		lastZoom: null,
		waiter: null
	};

	const anchorZoomCenter = () => {
		const viewport = getPaneViewport(refs.timelinePane);
		const live2 = axisRange(viewport);

		if(!live2) {
			return;
		}

		scrolling.pendingRestore = {
			ms: live2.start + ((getScrollStart(viewport) + viewport.clientWidth / 2) / viewport.scrollWidth) * (live2.end - live2.start),
			align: "center"
		};
	};

	const anchorZoomPointer = (clientX) => {
		const viewport = getPaneViewport(refs.timelinePane);
		const live2 = axisRange(viewport);

		if(!live2) {
			return;
		}

		const offsetPx = trackPoint(viewport, clientX).offset;

		scrolling.pendingRestore = {
			ms: live2.start + ((getScrollStart(viewport) + offsetPx) / viewport.scrollWidth) * (live2.end - live2.start),
			align: "start",
			offsetPx
		};
	};

	const zoomButton = (direction) => {
		const isIn = direction > 0;
		const label = () => (isIn ? settings().i18n.labels.zoomIn : settings().i18n.labels.zoomOut);
		const enabled = () => (isIn ? canZoomIn() : canZoomOut());
		const button = Button({
			variant: "ghost",
			size: "icon-xs",
			id: uid("gantt-zoom"),
			"data-slot": "tooltip-trigger",
			"aria-label": label,
			"aria-disabled": () => (enabled() ? null : "true"),
			class: isIn
				? "text-muted-foreground hover:text-foreground size-5! rounded-b-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent"
				: "text-muted-foreground hover:text-foreground size-5! rounded-t-none border-t aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent",
			onclick: () => untracked(() => {
				if(!enabled()) {
					return;
				}

				if(config().zoom === undefined) {
					anchorZoomCenter();
				}

				const step = zoomRange().step === undefined ? 0.25 : zoomRange().step;

				setZoomValue(+(zoom() + step * direction).toFixed(2));
			})
		}, (isIn ? PlusIcon : MinusIcon)({ class: "size-3", "aria-hidden": "true" }));

		return Tooltip({ delayDuration: ZOOM_TOOLTIP_DELAY }, TooltipTrigger(button), TooltipContent({ side: "left" }, label));
	};

	const chipsNode = () => {
		const chips = ui.chips.v;

		if(chips.length === 0) {
			return null;
		}

		const scrollToChip = (chip) => {
			const viewport = getPaneViewport(refs.timelinePane);

			if(!viewport) {
				return;
			}

			const target = Math.max(0, chip.target);

			viewport.scrollTo({ left: getComputedStyle(viewport).direction === "rtl" ? -target : target, behavior: "smooth" });

			const bar = viewport.querySelector(`[data-gantt-row-id="${CSS.escape(chip.id)}"] [data-slot=gantt-bar]`);

			if(bar) {
				bar.focus({ preventScroll: true });
			}
		};

		return el("div", { "data-slot": "gantt-offscreen-chips", class: "pointer-events-none absolute inset-0 z-30 overflow-hidden" },
			chips.map((chip) => {
				const button = el("button", {
					type: "button",
					id: uid("gantt-chip"),
					"data-slot": "gantt-offscreen-chip",
					"data-side": chip.side,
					"aria-label": settings().i18n.labels.jumpToBar(chip.label),
					class: "bg-background text-muted-foreground hover:text-foreground pointer-events-auto absolute flex size-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border shadow-xs",
					style: Object.assign({ top: `${chip.top}px` }, chip.side === "start" ? { insetInlineStart: "0.5rem" } : { insetInlineEnd: "0.875rem" }),
					onclick: () => scrollToChip(chip)
				},
				(chip.side === "start" ? ChevronLeftIcon : ChevronRightIcon)({ class: "size-3", "aria-hidden": "true" }),
				el("span", { "aria-hidden": "true", class: "ring-background absolute -end-px -top-px size-1.5 rounded-full ring-1", style: { background: chip.color || "var(--color-primary)" } }));

				return Tooltip({ delayDuration: ZOOM_TOOLTIP_DELAY }, TooltipTrigger(button), TooltipContent({ side: chip.side === "start" ? "right" : "left" },
					el("div", { class: "font-medium" }, chip.label),
					chip.startMs !== null
						? el("div", { class: "opacity-80" }, format(toZoned(new Date(chip.startMs), timeZone()), "MMM d, yyyy", { locale: settings().locale }))
						: null));
			}));
	};

	const timelinePane = el("div", { "data-slot": "gantt-timeline-pane", class: "relative h-full min-w-0 flex-1" },
		when(() => config().zoomControl, () => el("div", {
			"data-slot": "gantt-zoom",
			class: "bg-background absolute end-[calc(0.75rem+var(--gantt-zoom-shift,0px))] bottom-5 z-40 flex flex-col rounded-md border shadow-sm transition-[inset-inline-end] duration-200"
		}, zoomButton(1), zoomButton(-1))),
		timelineArea,
		when(customScrollbars, () => rail("gantt-timeline-scrollbar-rail")),
		() => (config().offscreenIndicators ? chipsNode() : null));

	refs.timelinePane = timelinePane;

	const body = el("div", { class: "relative flex min-h-0 flex-1" },
		treePane,
		splitter,
		timelinePane,
		when(() => st().loading, () => el("div", {
			"data-slot": "gantt-loading",
			class: "bg-background/60 absolute inset-0 z-50 flex items-center justify-center"
		}, el("span", { class: "text-muted-foreground animate-pulse text-sm" }, () => settings().i18n.labels.loading))),
		() => {
			const drag = st().drag;
			const render = drag ? (drag.kind === "move" ? config().renderDragPreview : config().renderResizeIndicator) : null;

			if(!render) {
				return null;
			}

			return el("div", {
				"data-slot": drag.kind === "move" ? "gantt-drag-overlay" : "gantt-resize-indicator",
				"data-custom": "",
				class: "pointer-events-none fixed top-0 left-0 z-100 will-change-transform",
				style: { visibility: "hidden" }
			}, render({
				occurrence: drag.occurrence,
				kind: drag.kind,
				start: drag.proposedStart,
				end: drag.proposedEnd,
				valid: drag.valid,
				baseline: resolveEventBaseline(drag.occurrence.event)
			}));
		});

	refs.body = body;

	const treeViewport = getPaneViewport(treeArea);
	const timelineViewport = getPaneViewport(timelineArea);

	// ----- container width -----
	const bodyObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
		ui.containerWidth = body.clientWidth;
	});

	if(bodyObserver) {
		bodyObserver.observe(body);
		onDispose(() => bodyObserver.disconnect());
	}

	// ----- lockstep vertical scroll -----
	const link = (source, target) => {
		const last = { top: source.scrollTop };

		source.addEventListener("scroll", () => {
			if(source.scrollTop === last.top) {
				return;
			}

			last.top = source.scrollTop;

			if(target.scrollTop !== source.scrollTop) {
				target.scrollTop = source.scrollTop;
			}
		});
	};

	link(treeViewport, timelineViewport);
	link(timelineViewport, treeViewport);

	const lockedWheel = (e) => {
		if(e.ctrlKey || e.metaKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) {
			return;
		}

		const max = timelineViewport.scrollHeight - timelineViewport.clientHeight;

		if(max <= 0) {
			return;
		}

		const unit = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? timelineViewport.clientHeight : 1);
		const next = Math.max(0, Math.min(max, timelineViewport.scrollTop + e.deltaY * unit));

		e.preventDefault();
		timelineViewport.scrollTop = next;
		treeViewport.scrollTop = next;
	};

	treeViewport.addEventListener("wheel", lockedWheel, { passive: false });
	timelineViewport.addEventListener("wheel", lockedWheel, { passive: false });

	// ----- linked row hover -----
	const hover = { current: null };
	const applyHover = (id) => {
		if(id === hover.current) {
			return;
		}

		if(hover.current) {
			body.querySelectorAll(`[data-gantt-row-id="${CSS.escape(hover.current)}"]`).forEach((node) => node.removeAttribute("data-hover"));
		}

		if(id) {
			body.querySelectorAll(`[data-gantt-row-id="${CSS.escape(id)}"]`).forEach((node) => node.setAttribute("data-hover", ""));
		}

		hover.current = id;
	};

	body.addEventListener("pointerover", (e) => {
		const rowNode = e.target && e.target.closest ? e.target.closest("[data-gantt-row-id]") : null;

		applyHover(rowNode ? rowNode.getAttribute("data-gantt-row-id") : null);
	});
	body.addEventListener("pointerleave", () => applyHover(null));

	// ----- auto-centering (until the user scrolls) -----
	const anchorMs = () => st().date.getTime();
	const initialCenter = () => (config().initialCenter instanceof Date ? config().initialCenter.getTime() : config().initialCenter);

	const runCenter = () => untracked(() => {
		if(scrolling.waiter) {
			scrolling.waiter.disconnect();
			scrolling.waiter = null;
		}

		const key = `${scale()}:${anchorMs()}:${config().scrollbars}`;

		if(scrolling.manage.key !== key) {
			const slideContinuation = scrolling.manage.userTook && gantt.internals.didAnchorSlide();

			scrolling.manage = slideContinuation
				? { key, buffered: scrolling.manage.buffered, userTook: true }
				: { key, buffered: false, userTook: false };
		}

		if(scrolling.manage.userTook) {
			return;
		}

		const axis = timelineViewport.querySelector("[data-gantt-axis]");

		if(!axis) {
			return;
		}

		if(timelineViewport.clientWidth === 0) {
			if(typeof ResizeObserver !== "undefined") {
				scrolling.waiter = new ResizeObserver(() => {
					if(timelineViewport.clientWidth > 0) {
						runCenter();
					}
				});
				scrolling.waiter.observe(timelineViewport);
			}

			return;
		}

		if(config().infiniteScroll && !scrolling.manage.buffered) {
			scrolling.manage.buffered = true;
			scrolling.extendLock = true;
			gantt.internals.extendRange("before");
			gantt.internals.extendRange("after");

			return;
		}

		scrolling.extendLock = false;

		if(timelineViewport.scrollWidth <= timelineViewport.clientWidth) {
			return;
		}

		const active = st().activeRange;
		const center = initialCenter();
		const nowMs = Date.now();
		const target = typeof center === "number"
			? center
			: (center === "anchor" ? anchorMs() : (nowMs >= active.start.getTime() && nowMs < active.end.getTime() ? nowMs : anchorMs()));
		const fraction = Math.min(Math.max((target - rangeStartMs()) / (rangeEndMs() - rangeStartMs()), 0), 1);

		setScrollStart(timelineViewport, Math.max(0, fraction * timelineViewport.scrollWidth - timelineViewport.clientWidth / 2));
	});

	const runSeat = () => untracked(() => {
		const currentZoom = zoom();

		if(scrolling.lastZoom !== null && scrolling.lastZoom !== currentZoom && !scrolling.pendingRestore && scrolling.fineCenter !== null) {
			scrolling.pendingRestore = { ms: scrolling.fineCenter, align: "center" };
		}

		scrolling.lastZoom = currentZoom;

		const seat = (attempt) => {
			if(scrolling.pendingRestore) {
				if(timelineViewport.clientWidth === 0 && attempt < 20) {
					requestAnimationFrame(() => seat(attempt + 1));

					return;
				}

				const { ms, align, offsetPx } = scrolling.pendingRestore;
				const fraction = Math.min(Math.max((ms - rangeStartMs()) / (rangeEndMs() - rangeStartMs()), 0), 1);
				const offset = offsetPx === undefined ? (align === "center" ? timelineViewport.clientWidth / 2 : 0) : offsetPx;

				scrolling.pendingRestore = null;
				setScrollStart(timelineViewport, Math.max(0, fraction * timelineViewport.scrollWidth - offset));
			}

			scrolling.extendLock = false;
		};

		seat(0);
	});

	// React runs these as layout effects after the commit; the microtask runs
	// once every synchronous DOM update of this change has landed.
	const layoutQueue = { center: false, seat: false, queued: false };
	const flushLayout = () => {
		layoutQueue.queued = false;

		const doCenter = layoutQueue.center;
		const doSeat = layoutQueue.seat;

		layoutQueue.center = false;
		layoutQueue.seat = false;

		if(doCenter) {
			runCenter();
		}

		if(doSeat) {
			runSeat();
		}
	};
	const queueLayout = (which) => {
		layoutQueue[which] = true;

		if(!layoutQueue.queued) {
			layoutQueue.queued = true;
			queueMicrotask(flushLayout);
		}
	};

	onChange(() => [scale(), anchorMs(), initialCenter(), config().scrollbars, config().infiniteScroll, rangeKey()].join("|"), () => queueLayout("center"), { immediate: true });
	onChange(() => [rangeKey(), zoom(), scale(), config().scrollbars].join("|"), () => queueLayout("seat"), { immediate: true });
	onChange(scale, () => {
		// ReUI keys the ScrollAreas by scale (a fresh mount per scale)
		timelineViewport.scrollTop = 0;
		treeViewport.scrollTop = 0;
	});

	// ----- infinite scroll -----
	const markIntent = () => {
		scrolling.lastUserScroll = performance.now();
	};

	timelinePane.addEventListener("wheel", (e) => {
		if(!e.ctrlKey && !e.metaKey) {
			markIntent();
		}
	}, { passive: true });
	timelinePane.addEventListener("pointerdown", (e) => {
		if(e.target && e.target.closest && e.target.closest("[data-slot=scroll-area-scrollbar], [data-slot=gantt-timeline-header], [data-gantt-native-scroll]")) {
			markIntent();
		}
	});
	timelinePane.addEventListener("touchstart", markIntent, { passive: true });
	timelinePane.addEventListener("keydown", markIntent);

	const tryExtend = (direction) => {
		const live2 = axisRange(timelineViewport);

		if(!live2) {
			return;
		}

		scrolling.extendLock = true;
		scrolling.manage.userTook = true;
		scrolling.pendingRestore = {
			ms: live2.start + (getScrollStart(timelineViewport) / timelineViewport.scrollWidth) * (live2.end - live2.start),
			align: "start"
		};

		if(!gantt.internals.extendRange(direction)) {
			scrolling.pendingRestore = null;
			scrolling.extendLock = false;
		}
	};

	timelineViewport.addEventListener("scroll", () => {
		if(!untracked(config).infiniteScroll || scrolling.extendLock || performance.now() - scrolling.lastUserScroll > 1200) {
			return;
		}

		if(timelineViewport.scrollWidth <= timelineViewport.clientWidth + 8) {
			return;
		}

		const edge = untracked(metrics).infiniteEdge;
		const fromStart = getScrollStart(timelineViewport);
		const fromEnd = timelineViewport.scrollWidth - fromStart - timelineViewport.clientWidth;

		if(fromStart < edge) {
			tryExtend("before");
		} else if(fromEnd < edge) {
			tryExtend("after");
		}
	});

	timelineViewport.addEventListener("wheel", (e) => {
		if(!untracked(config).infiniteScroll || e.ctrlKey || e.metaKey || scrolling.extendLock || e.deltaX === 0) {
			return;
		}

		if(timelineViewport.scrollWidth <= timelineViewport.clientWidth + 8) {
			return;
		}

		const isRtl = getComputedStyle(timelineViewport).direction === "rtl";
		const towardStart = isRtl ? e.deltaX > 0 : e.deltaX < 0;

		if(towardStart && getScrollStart(timelineViewport) <= 0) {
			tryExtend("before");
		} else if(!towardStart && getScrollStart(timelineViewport) + timelineViewport.clientWidth >= timelineViewport.scrollWidth - 1) {
			tryExtend("after");
		}
	}, { passive: true });

	// ----- visible-center report (drives the nav title) -----
	const center = { raf: 0, lastKey: "" };
	const keyFormat = () => ({ day: "yyyy-MM-dd", week: "RRRR-'W'II", month: "yyyy-MM", quarter: "yyyy-qqq", year: "yyyy" })[untracked(scale)];
	const measureCenter = () => {
		center.raf = 0;

		const live2 = axisRange(timelineViewport);

		if(!live2) {
			return;
		}

		const fraction = (getScrollStart(timelineViewport) + timelineViewport.clientWidth / 2) / Math.max(1, timelineViewport.scrollWidth);
		const centerMs = live2.start + fraction * (live2.end - live2.start);
		const centerDate = new Date(centerMs);
		const key = format(toZoned(centerDate, untracked(timeZone)), keyFormat());

		scrolling.fineCenter = centerMs;

		if(key === center.lastKey) {
			return;
		}

		center.lastKey = key;
		gantt.internals.setViewportCenter(centerDate);
	};
	const scheduleCenter = () => {
		if(!center.raf) {
			center.raf = requestAnimationFrame(measureCenter);
		}
	};

	timelineViewport.addEventListener("scroll", scheduleCenter);
	onChange(() => [scale(), timeZone(), rangeKey()].join("|"), () => {
		center.lastKey = "";
		scheduleCenter();
	}, { immediate: true });

	// ----- ctrl/cmd + wheel zoom -----
	timelineViewport.addEventListener("wheel", (e) => untracked(() => {
		if(!config().wheelZoom || (!e.ctrlKey && !e.metaKey)) {
			return;
		}

		const lines = e.deltaMode === 1 ? 16 : (e.deltaMode === 2 ? 400 : 1);
		const next = clampZoom(zoom() * Math.exp(-e.deltaY * lines * 0.002));

		if(Math.abs(next - zoom()) < 1e-4) {
			return;
		}

		e.preventDefault();

		if(config().zoom === undefined) {
			anchorZoomPointer(e.clientX);
		}

		setZoomValue(+next.toFixed(4));
	}), { passive: false });

	// ----- off-screen chips -----
	const chips = { raf: 0 };
	const sameChips = (a, b) => a.length === b.length && a.every((chip, i) => chip.id === b[i].id && chip.side === b[i].side && chip.top === b[i].top && chip.target === b[i].target);
	const measureChips = () => {
		chips.raf = 0;

		const paneRect = timelinePane.getBoundingClientRect();
		const headerNode = timelineViewport.querySelector("[data-slot=gantt-timeline-header]");
		const headerBottom = headerNode ? headerNode.getBoundingClientRect().bottom - paneRect.top : 0;
		const trackW = timelineViewport.scrollWidth;
		const visibleStart = getScrollStart(timelineViewport);
		const visibleEnd = visibleStart + timelineViewport.clientWidth;
		const zoomEl = timelinePane.querySelector("[data-slot=gantt-zoom]");
		const zoomRect = zoomEl ? zoomEl.getBoundingClientRect() : null;
		const zoomBand = zoomRect ? { top: zoomRect.top - paneRect.top - 8, bottom: zoomRect.bottom - paneRect.top + 8 } : null;
		const found = { inZoomBand: false };
		const next = Array.from(timelineViewport.querySelectorAll("[data-gantt-row]")).flatMap((rowEl) => {
			const from = parseFloat(rowEl.dataset.ganttBarMin || "");
			const to = parseFloat(rowEl.dataset.ganttBarMax || "");

			if(Number.isNaN(from) || Number.isNaN(to)) {
				return [];
			}

			const rect = rowEl.getBoundingClientRect();
			const top = rect.top - paneRect.top + rect.height / 2;

			if(top < headerBottom + 10 || top > paneRect.height - 16) {
				return [];
			}

			const startPx = from * trackW;
			const endPx = to * trackW;
			const startMs = parseFloat(rowEl.dataset.ganttBarStartMs || "");
			const base = {
				id: rowEl.dataset.ganttRowId || "",
				top: Math.round(top),
				color: rowEl.dataset.ganttBarColor,
				label: rowEl.dataset.ganttBarLabel || "",
				startMs: Number.isNaN(startMs) ? null : startMs
			};

			if(endPx <= visibleStart + 2) {
				return [Object.assign({}, base, { side: "start", target: startPx - 24 })];
			}

			if(startPx >= visibleEnd - 2) {
				if(zoomBand && top >= zoomBand.top && top <= zoomBand.bottom) {
					found.inZoomBand = true;
				}

				return [Object.assign({}, base, { side: "end", target: endPx - timelineViewport.clientWidth + 24 })];
			}

			return [];
		});

		if(zoomEl) {
			zoomEl.style.setProperty("--gantt-zoom-shift", found.inZoomBand ? "28px" : "0px");
		}

		if(!sameChips(untracked(() => ui.chips.v), next)) {
			ui.chips = box(next);
		}
	};
	const scheduleChips = () => {
		if(!chips.raf) {
			chips.raf = requestAnimationFrame(measureChips);
		}
	};

	timelineViewport.addEventListener("scroll", scheduleChips);

	if(typeof ResizeObserver !== "undefined") {
		const chipObserver = new ResizeObserver(scheduleChips);

		chipObserver.observe(timelineViewport);
		onDispose(() => chipObserver.disconnect());
	}

	onChange(() => [occurrences(), scale(), rangeKey(), zoom(), rows().length, clampedTreeWidth(), config().scrollbars, config().offscreenIndicators],
		scheduleChips, { immediate: true, equals: (a, b) => a.length === b.length && a.every((value, i) => Object.is(value, b[i])) });

	onDispose(() => {
		[center.raf, chips.raf].forEach((raf) => {
			if(raf) {
				cancelAnimationFrame(raf);
			}
		});

		if(scrolling.waiter) {
			scrolling.waiter.disconnect();
		}
	});

	return body;
};

/**
 * `GanttView({ interval, class })` — the tree + timeline body; goes inside a
 * `Gantt`. `interval` (minutes) overrides the day-scale unit.
 */
export const GanttView = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "interval"]);

	return ganttPart((marker, current) => el("div", Object.assign({
		"data-slot": "gantt-view",
		"data-scale": () => (current() ? current().getState().scale : null),
		"aria-busy": () => (current() && current().getState().loading ? "true" : null)
	}, rest, {
		class: () => {
			const config = current() ? current().viewConfig() : {};

			return cn("flex min-h-0 flex-1 flex-col overflow-hidden", config.classNames && config.classNames.view, own.class);
		}
	}), marker), (gantt) => buildView(gantt, own));
};
