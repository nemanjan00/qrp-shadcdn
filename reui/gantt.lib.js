/**
 * reui/gantt.lib.js — the Gantt's pure date/layout helpers: zoned ranges per
 * scale, lane packing, the event index, dependency routing, the resource tree
 * and off-day resolution. Framework-free, so they are also public API.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { TZDate } from "@date-fns/tz";
import { addDays, addMonths, addWeeks, addYears, differenceInMinutes, format, startOfDay, startOfMonth, startOfQuarter, startOfWeek, startOfYear } from "date-fns";
import { expandRecurrence } from "./gantt.recurrence.js";

/**
 * Packing-effective minimum in minutes: two schedules closer than this are
 * treated as concurrent so tiny events never stack invisibly.
 */
export const MIN_PACK_SLOT = 30;

/**
 * The instant re-expressed in the display time zone (TZDate extends Date).
 *
 * @param {Date} date
 * @param {string} timeZone
 * @returns {Date}
 */
export const toZoned = (date, timeZone) => new TZDate(date.getTime(), timeZone);

/** Zoned midnight of the day containing the instant. */
export const zonedStartOfDay = (date, timeZone) => startOfDay(toZoned(date, timeZone));

/** Stable per-day key in the display time zone. */
export const getDayKey = (date, timeZone) => format(toZoned(date, timeZone), "yyyy-MM-dd");

/** Day length in minutes; 1380/1500 on DST transition days. */
export const getDayTotalMinutes = (dayStart, timeZone) => {
	const next = zonedStartOfDay(addDays(toZoned(dayStart, timeZone), 1), timeZone);

	return differenceInMinutes(next, dayStart);
};

export const snapMinutes = (minutes, snap) => Math.round(minutes / snap) * snap;

/**
 * Axis range for the anchor date at the given scale.
 *
 * @param {("day"|"week"|"month"|"quarter"|"year")} scale
 * @param {Date} date anchor
 * @param {{timeZone: string, weekStartsOn: number}} opts
 * @returns {{visibleRange: {start: Date, end: Date}, activeRange: {start: Date, end: Date}}}
 */
export const getGanttDateRange = (scale, date, opts) => {
	const { timeZone, weekStartsOn } = opts;
	const zoned = toZoned(date, timeZone);

	if(scale === "week") {
		const start = startOfWeek(zoned, { weekStartsOn });
		const range = { start, end: addWeeks(start, 1) };

		return { activeRange: range, visibleRange: range };
	}

	if(scale === "month") {
		const start = startOfMonth(zoned);
		const range = { start, end: startOfMonth(addMonths(zoned, 1)) };

		return { activeRange: range, visibleRange: range };
	}

	if(scale === "quarter") {
		// week-aligned so the axis partitions into uniform week units
		const quarterStart = startOfQuarter(zoned);
		const quarterEnd = startOfQuarter(addMonths(zoned, 3));
		const start = startOfWeek(quarterStart, { weekStartsOn });
		const alignedEnd = startOfWeek(quarterEnd, { weekStartsOn });
		const end = alignedEnd < quarterEnd ? addWeeks(alignedEnd, 1) : alignedEnd;

		return { activeRange: { start: quarterStart, end: quarterEnd }, visibleRange: { start, end } };
	}

	if(scale === "year") {
		const start = startOfYear(zoned);
		const range = { start, end: startOfYear(addYears(zoned, 1)) };

		return { activeRange: range, visibleRange: range };
	}

	const start = startOfDay(zoned);
	const range = { start, end: addDays(start, 1) };

	return { activeRange: range, visibleRange: range };
};

/** The anchor date stepped one period forward (1) or backward (-1). */
export const stepGanttDate = (scale, date, direction, opts) => {
	const zoned = toZoned(date, opts.timeZone);

	if(scale === "week") {
		return addWeeks(zoned, direction);
	}

	if(scale === "month") {
		return addMonths(zoned, direction);
	}

	if(scale === "quarter") {
		return addMonths(zoned, direction * 3);
	}

	if(scale === "year") {
		return addYears(zoned, direction);
	}

	return addDays(zoned, direction);
};

export const rangesIntersect = (a, b) => a.start < b.end && a.end > b.start;

export const eventsOverlap = (a, b) => a.start < b.end && a.end > b.start;

/** Half-open intersection, except a zero-length occurrence compares its start closed. */
export const occurrenceIntersects = (occ, range) => {
	if(occ.end.getTime() === occ.start.getTime()) {
		return occ.start >= range.start && occ.start < range.end;
	}

	return rangesIntersect(occ, range);
};

export const spansMultipleDays = (occ) => occ.end.getTime() - occ.start.getTime() > 24 * 60 * 60 * 1000;

/**
 * The subject's validated planned window, or null (both instants, end not
 * before start, non-recurring).
 *
 * @param {{baselineStart?: Date, baselineEnd?: Date, recurrence?: *}} subject
 * @returns {{start: Date, end: Date, milestone: boolean}|null}
 */
export const resolveEventBaseline = (subject) => {
	if(!subject.baselineStart || !subject.baselineEnd || subject.recurrence) {
		return null;
	}

	const startMs = subject.baselineStart.getTime();
	const endMs = subject.baselineEnd.getTime();

	if(endMs < startMs) {
		return null;
	}

	return { start: subject.baselineStart, end: subject.baselineEnd, milestone: endMs === startMs };
};

/**
 * Finish-to-start connector geometry from one or more predecessors' end
 * anchors into a successor's start anchor (an elbow, or a loop when the source
 * has no room ahead). Several sources share one trunk and arrowhead.
 *
 * @param {{x: number, y: number}|Array<{x: number, y: number}>} from
 * @param {{x: number, y: number}} to
 * @param {{clearance: number, laneStep: number, arrowSize: number, minStub?: number}} opts
 * @returns {{line: string, arrow: string}}
 */
export const buildDependencyPath = (from, to, opts) => {
	const { clearance, laneStep, arrowSize } = opts;
	const minStub = opts.minStub === undefined ? arrowSize / 4 : opts.minStub;
	const sources = Array.isArray(from) ? from : [from];
	const lineEndX = to.x - arrowSize;
	const arrow = `M ${to.x} ${to.y} L ${lineEndX} ${to.y - arrowSize * 0.6} L ${lineEndX} ${to.y + arrowSize * 0.6} Z`;
	const fits = (source) => lineEndX - source.x >= minStub;
	const latest = Math.max(...sources.filter(fits).map((source) => source.x));
	const trunkX = sources.every(fits)
		? Math.min(latest + clearance, lineEndX)
		: Math.max(Math.min(latest + clearance, lineEndX), to.x - clearance);
	const line = sources.map((source) => {
		if(fits(source)) {
			return `M ${source.x} ${source.y} H ${trunkX} V ${to.y} H ${lineEndX}`;
		}

		const midY = to.y >= source.y ? source.y + laneStep : source.y - laneStep;

		return `M ${source.x} ${source.y} H ${source.x + clearance} V ${midY} H ${trunkX} V ${to.y} H ${lineEndX}`;
	}).join(" ");

	return { line, arrow };
};

/** Actual end against the planned end; null when no valid baseline exists. */
export const getBaselineVariance = (event) => {
	const baseline = resolveEventBaseline(event);

	if(!baseline) {
		return null;
	}

	const deltaMs = event.end.getTime() - baseline.end.getTime();

	if(deltaMs > 0) {
		return "late";
	}

	return deltaMs < 0 ? "early" : "on-time";
};

/** Identity of a schedule across time edits: event id + series position. */
export const getLaneKey = (occurrence) => `${occurrence.eventId}::${occurrence.recurrenceIndex || 0}`;

const clusterOf = (items) => items.reduce((acc, item) => {
	if(item.startMin >= acc.end) {
		acc.clusters.push([]);
		acc.end = -Infinity;
	}

	acc.clusters[acc.clusters.length - 1].push(item);
	acc.end = Math.max(acc.end, item.effEnd);

	return acc;
}, { clusters: [], end: -Infinity }).clusters;

const packCluster = (cluster, preferredLanes) => {
	const laneIntervals = [];
	const isFree = (lane, item) => !(laneIntervals[lane] || []).some((iv) => iv.from < item.effEnd && iv.to > item.startMin);
	const claim = (lane, item) => {
		while(laneIntervals.length <= lane) {
			laneIntervals.push([]);
		}

		const interval = { from: item.startMin, to: item.effEnd };

		laneIntervals[lane].push(interval);
		item.lane = lane;
		item.interval = interval;
	};
	const release = (item) => {
		const occupants = laneIntervals[item.lane] || [];
		const at = occupants.indexOf(item.interval);

		if(at >= 0) {
			occupants.splice(at, 1);
		}
	};
	const lowest = (item, below) => {
		let lane = 0;

		while(lane < below && !isFree(lane, item)) {
			lane += 1;
		}

		return lane;
	};

	// pass 1: untouched schedules keep their remembered lane
	const pending = cluster.filter((item) => {
		const memo = preferredLanes ? preferredLanes.get(getLaneKey(item.seg.occurrence)) : undefined;
		const untouched = memo !== undefined &&
			memo.startMs === item.seg.occurrence.start.getTime() &&
			memo.endMs === item.seg.occurrence.end.getTime();

		if(untouched && memo.lane >= 0 && isFree(memo.lane, item)) {
			claim(memo.lane, item);

			return false;
		}

		return true;
	});

	// pass 2: the rest take the lowest free lane
	pending.forEach((item) => claim(lowest(item, Infinity), item));

	// pass 3: nothing floats above an empty lane
	cluster.slice().sort((a, b) => a.lane - b.lane || a.startMin - b.startMin).forEach((item) => {
		if(item.lane === 0) {
			return;
		}

		const lane = lowest(item, item.lane);

		if(lane < item.lane) {
			release(item);
			claim(lane, item);
		}
	});
};

/**
 * Overlap packing for one row's segments: writes column/columnCount/
 * columnSpan onto the segments in place.
 *
 * @param {object[]} segments GanttSegment[]
 * @param {{preferredLanes?: Map, mode?: "single"|"multiple"}} [options]
 */
export const packTimedSegments = (segments, options = {}) => {
	if(segments.length === 0) {
		return;
	}

	if(options.mode === "single") {
		segments.forEach((seg) => {
			seg.column = 0;
			seg.columnCount = 1;
			seg.columnSpan = 1;
		});

		return;
	}

	const items = segments.map((seg) => {
		const startMin = seg.startMin || 0;
		const endMin = seg.endMin === undefined ? startMin : seg.endMin;

		return { seg, startMin, effEnd: Math.max(endMin, startMin + MIN_PACK_SLOT), lane: -1 };
	}).sort((a, b) => a.startMin - b.startMin ||
		b.effEnd - b.startMin - (a.effEnd - a.startMin) ||
		a.seg.occurrence.key.localeCompare(b.seg.occurrence.key));

	const clusters = clusterOf(items);

	clusters.forEach((cluster) => packCluster(cluster, options.preferredLanes));

	// collapse the used lanes onto 0..n-1
	const used = Array.from(new Set(items.map((item) => item.lane))).sort((a, b) => a - b);
	const compacted = new Map(used.map((lane, index) => [lane, index]));
	const columnCount = used.length;

	items.forEach((item) => {
		item.lane = compacted.get(item.lane) || 0;
		item.seg.column = item.lane;
		item.seg.columnCount = columnCount;
	});

	// partial-overlap expansion: widen into free lanes
	clusters.forEach((cluster) => cluster.forEach((item) => {
		let span = 1;

		while(item.lane + span < columnCount && !cluster.some((other) => other !== item &&
			other.lane === item.lane + span &&
			other.startMin < item.effEnd &&
			other.effEnd > item.startMin)) {
			span += 1;
		}

		item.seg.columnSpan = span;
	}));
};

export const defaultEventOrder = (a, b) => a.start.getTime() - b.start.getTime() ||
	b.end.getTime() - b.start.getTime() - (a.end.getTime() - a.start.getTime()) ||
	a.key.localeCompare(b.key);

/**
 * Every occurrence of `events` inside `visibleRange`, sorted.
 *
 * @param {object[]} events
 * @param {{start: Date, end: Date}} visibleRange
 * @param {{timeZone: string, getOccurrences?: Function, eventOrder?: Function}} opts
 * @returns {{occurrences: object[]}}
 */
export const buildEventIndex = (events, visibleRange, opts) => {
	const { timeZone } = opts;
	const order = opts.eventOrder || defaultEventOrder;
	// RECURRENCE-ID overrides: an edited single occurrence replaces its instant
	const overrideTimes = events.reduce((map, event) => {
		if(event.recurringEventId && event.originalStart) {
			const times = map.get(event.recurringEventId) || new Set();

			times.add(event.originalStart.getTime());
			map.set(event.recurringEventId, times);
		}

		return map;
	}, new Map());

	const occurrences = events.flatMap((event) => {
		const replaced = overrideTimes.get(event.id);
		const custom = opts.getOccurrences ? opts.getOccurrences(event, visibleRange, { timeZone }) : null;

		if(custom) {
			return custom.flatMap((occ, i) => {
				if((replaced && replaced.has(occ.start.getTime())) || !occurrenceIntersects(occ, visibleRange)) {
					return [];
				}

				return [{
					key: `${event.id}::${occ.start.toISOString()}`,
					eventId: event.id,
					event,
					start: occ.start,
					end: occ.end,
					allDay: event.allDay || false,
					isRecurring: true,
					recurrenceIndex: i
				}];
			});
		}

		const expanded = expandRecurrence(event, visibleRange, { timeZone });

		return replaced ? expanded.filter((occ) => !replaced.has(occ.start.getTime())) : expanded;
	});

	occurrences.sort(order);

	return { occurrences };
};

/** Cache key for a range. */
export const getRangeKey = (range) => `${range.start.getTime()}-${range.end.getTime()}`;

/** Depth-first flatten of the resource tree (parents included). */
export const flattenResources = (resources, depth = 0) => resources.flatMap((resource) => [{ resource, depth }]
	.concat(resource.children && resource.children.length ? flattenResources(resource.children, depth + 1) : []));

/** Depth-first lookup of one node in the tree. */
export const findResource = (resources, id) => resources.reduce((found, resource) => {
	if(found) {
		return found;
	}

	if(resource.id === id) {
		return resource;
	}

	return resource.children && resource.children.length ? findResource(resource.children, id) : null;
}, null);

/**
 * Pure tree move: `resourceId` reinserted under `parentId` (null = root) at
 * `index`. Returns a new tree, or null for an impossible move.
 *
 * @param {object[]} resources
 * @param {string} resourceId
 * @param {string|null} parentId
 * @param {number} index
 * @returns {object[]|null}
 */
export const reorderResources = (resources, resourceId, parentId, index) => {
	const found = { moved: null };
	const strip = (nodes) => nodes.flatMap((node) => {
		if(node.id === resourceId) {
			found.moved = node;

			return [];
		}

		if(!node.children || !node.children.length) {
			return [node];
		}

		return [Object.assign({}, node, { children: strip(node.children) })];
	});
	const stripped = strip(resources);
	const moved = found.moved;

	if(!moved) {
		return null;
	}

	const contains = (node, id) => node.id === id || Boolean(node.children && node.children.some((child) => contains(child, id)));

	if(parentId !== null && contains(moved, parentId)) {
		return null;
	}

	const spliced = (list) => {
		const next = list.slice();

		next.splice(Math.min(Math.max(index, 0), next.length), 0, moved);

		return next;
	};
	const insert = (nodes) => nodes.map((node) => {
		if(node.id === parentId) {
			return Object.assign({}, node, { children: spliced(node.children || []) });
		}

		if(!node.children || !node.children.length) {
			return node;
		}

		return Object.assign({}, node, { children: insert(node.children) });
	});
	const next = parentId === null ? spliced(stripped) : insert(stripped);

	if(parentId !== null && !flattenResources(next).some((entry) => entry.resource.id === resourceId)) {
		return null;
	}

	return next;
};

const DEFAULT_WEEKEND_DAYS = [0, 6];

/**
 * Whether a day is an off (non-working) day in the display zone.
 *
 * @param {Date} day
 * @param {string} timeZone
 * @param {boolean|object|undefined} config `true`, or `{ weekendDays, dates, isOffDay }`
 * @returns {boolean}
 */
export const resolveOffDay = (day, timeZone, config) => {
	if(!config) {
		return false;
	}

	const resolved = config === true ? {} : config;
	const weekendDays = resolved.weekendDays || DEFAULT_WEEKEND_DAYS;

	if(weekendDays.includes(toZoned(day, timeZone).getDay())) {
		return true;
	}

	if(resolved.dates && resolved.dates.length) {
		const key = getDayKey(day, timeZone);

		if(resolved.dates.some((date) => getDayKey(date, timeZone) === key)) {
			return true;
		}
	}

	return resolved.isOffDay ? Boolean(resolved.isOffDay(day)) : false;
};
