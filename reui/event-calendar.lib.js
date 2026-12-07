/**
 * reui/event-calendar.lib.js — the framework-free core of EventCalendar: zoned
 * day math, view ranges, recurrence expansion (an RRULE subset), segmentation,
 * overlap packing, the per-day event index and the i18n defaults.
 * Ported from ReUI (https://reui.io/docs/components/event-calendar, MIT, Keenthemes).
 */

import { TZDate } from "@date-fns/tz";
import {
	addDays,
	addMonths,
	addWeeks,
	addYears,
	differenceInCalendarDays,
	differenceInMinutes,
	format,
	isSameMonth,
	isSameYear,
	startOfDay,
	startOfMonth,
	startOfWeek,
	subMilliseconds
} from "date-fns";

/** Packing-effective minimum in minutes so tiny events do not stack invisibly. */
export const MIN_PACK_SLOT = 30;

/** The instant re-expressed in the display time zone (TZDate extends Date). */
export const toZoned = (date, timeZone) => new TZDate(date.getTime(), timeZone);

/** Zoned midnight of the day containing the instant. */
export const zonedStartOfDay = (date, timeZone) => startOfDay(toZoned(date, timeZone));

/** Stable per-day key in the display time zone. */
export const getDayKey = (date, timeZone) => format(toZoned(date, timeZone), "yyyy-MM-dd");

/** Day length in minutes; 1380/1500 on DST transition days - never assume 1440. */
export const getDayTotalMinutes = (dayStart, timeZone) => {
	const next = zonedStartOfDay(addDays(toZoned(dayStart, timeZone), 1), timeZone);

	return differenceInMinutes(next, dayStart);
};

export const snapMinutes = (minutes, snap) => Math.round(minutes / snap) * snap;

/**
 * Visible (rendered grid) and active (logical period) ranges of a view.
 *
 * @param {string} view
 * @param {Date} date anchor
 * @param {{ timeZone: string, weekStartsOn: number, dayCount: number, agendaDayCount: number, fixedWeeks: boolean }} opts
 */
export const getViewDateRange = (view, date, opts) => {
	const { timeZone, weekStartsOn, dayCount, agendaDayCount, fixedWeeks } = opts;
	const zoned = toZoned(date, timeZone);

	if(view === "month") {
		const activeStart = startOfMonth(zoned);
		const activeEnd = startOfMonth(addMonths(zoned, 1));
		const visibleStart = startOfWeek(activeStart, { weekStartsOn });
		const visibleEnd = fixedWeeks
			? addDays(visibleStart, 42)
			: addWeeks(startOfWeek(addDays(activeEnd, -1), { weekStartsOn }), 1);

		return {
			activeRange: { start: activeStart, end: activeEnd },
			visibleRange: { start: visibleStart, end: visibleEnd }
		};
	}

	if(view === "week") {
		const start = startOfWeek(zoned, { weekStartsOn });
		const range = { start, end: addWeeks(start, 1) };

		return { activeRange: range, visibleRange: range };
	}

	if(view === "day" || view === "resource") {
		const start = startOfDay(zoned);
		const range = { start, end: addDays(start, 1) };

		return { activeRange: range, visibleRange: range };
	}

	const start = startOfDay(zoned);
	const length = view === "days" ? dayCount : agendaDayCount;
	const range = { start, end: addDays(start, Math.max(1, length)) };

	return { activeRange: range, visibleRange: range };
};

/** Day of month of the last day of the month containing the zoned date. */
const lastDayOfZonedMonth = (date) => addDays(startOfMonth(addMonths(date, 1)), -1).getDate();

/** The anchor date stepped one period forward or backward for the view. */
export const stepDate = (view, date, direction, opts) => {
	const zoned = toZoned(date, opts.timeZone);

	if(view === "month") {
		const stepped = addMonths(zoned, direction);

		// addMonths clamps into a shorter month and never restores the day, so
		// a month end sticks to the target month's end to keep stepping invertible.
		if(zoned.getDate() !== lastDayOfZonedMonth(zoned)) {
			return stepped;
		}

		return addDays(stepped, lastDayOfZonedMonth(stepped) - stepped.getDate());
	}

	if(view === "week") {
		return addWeeks(zoned, direction);
	}

	if(view === "day" || view === "resource") {
		return addDays(zoned, direction);
	}

	if(view === "days") {
		return addDays(zoned, direction * Math.max(1, opts.dayCount));
	}

	return addDays(zoned, direction * Math.max(1, opts.agendaDayCount));
};

export const rangesIntersect = (a, b) => a.start < b.end && a.end > b.start;

export const eventsOverlap = (a, b) => a.start < b.end && a.end > b.start;

/* ------------------------------------------------------------------ recurrence */

/** Guard: max window-intersecting occurrences per event per expansion. */
export const MAX_OCCURRENCES = 1000;
const MAX_ITERATIONS = 10000;

const PERIOD_MS = {
	daily: 86400000,
	weekly: 604800000,
	monthly: 2629746000,
	yearly: 31556952000
};

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/**
 * The error thrown for an RRULE part outside the supported subset.
 *
 * @param {string} part
 * @returns {Error}
 */
export const EventCalendarRecurrenceError = (part) => {
	const error = new Error(`Unsupported recurrence part: ${part}. Use the getOccurrences prop to plug a full RRULE engine for exotic rules.`);

	error.name = "EventCalendarRecurrenceError";

	return error;
};

const parseRRuleDate = (value, timeZone) => {
	const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value.trim().toUpperCase());

	if(!match) {
		throw EventCalendarRecurrenceError(`UNTIL=${value}`);
	}

	const [, y, m, d, hh = "23", mm = "59", ss = "59", z] = match;
	const date = (() => {
		if(z) {
			return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}Z`);
		}

		if(timeZone) {
			return new Date(new TZDate(+y, +m - 1, +d, +hh, +mm, +ss, timeZone).getTime());
		}

		return new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}`);
	})();

	if(Number.isNaN(date.getTime())) {
		throw EventCalendarRecurrenceError(`UNTIL=${value}`);
	}

	return date;
};

/**
 * Parse a raw RRULE line (with or without "RRULE:") into the structured subset.
 * Z-less UNTIL values are wall time in `timeZone`.
 */
export const parseRRuleString = (input, timeZone) => {
	const body = input.trim().replace(/^RRULE:/i, "");
	const rule = {};

	body.split(";").filter(Boolean).forEach((pair) => {
		const [rawKey, rawValue] = pair.split("=");
		const key = rawKey ? rawKey.toUpperCase() : rawKey;
		const value = rawValue === undefined ? "" : rawValue;

		if(key === "FREQ") {
			const freq = value.toLowerCase();

			if(!["daily", "weekly", "monthly", "yearly"].includes(freq)) {
				throw EventCalendarRecurrenceError(`FREQ=${value}`);
			}

			rule.freq = freq;
		} else if(key === "INTERVAL") {
			rule.interval = Math.max(1, parseInt(value, 10) || 1);
		} else if(key === "COUNT") {
			rule.count = Math.max(1, parseInt(value, 10) || 1);
		} else if(key === "UNTIL") {
			rule.until = parseRRuleDate(value, timeZone);
		} else if(key === "BYDAY") {
			rule.byWeekday = value.split(",").map((token) => {
				const found = /^(-?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(token.trim().toUpperCase());

				if(!found) {
					throw EventCalendarRecurrenceError(`BYDAY=${token}`);
				}

				return found[1] ? { day: found[2], ordinal: parseInt(found[1], 10) } : found[2];
			});
		} else if(key === "BYMONTHDAY") {
			rule.byMonthDay = value.split(",").map((v) => {
				const day = parseInt(v, 10);

				if(Number.isNaN(day)) {
					throw EventCalendarRecurrenceError(`BYMONTHDAY=${v}`);
				}

				return day;
			});
		} else if(key === "BYMONTH") {
			rule.byMonth = value.split(",").map((v) => parseInt(v, 10));
		} else if(key === "WKST") {
			const day = value.trim().toUpperCase();

			if(!WEEKDAYS.includes(day)) {
				throw EventCalendarRecurrenceError(`WKST=${value}`);
			}

			rule.weekStart = day;
		} else {
			throw EventCalendarRecurrenceError(key || pair);
		}
	});

	if(!rule.freq) {
		throw EventCalendarRecurrenceError("missing FREQ");
	}

	return rule;
};

/** Serialize the structured subset back to an RRULE line (without prefix). */
export const formatRRuleString = (rule) => {
	const pad = (n) => String(n).padStart(2, "0");
	const u = rule.until;

	return [
		`FREQ=${rule.freq.toUpperCase()}`,
		rule.interval && rule.interval > 1 ? `INTERVAL=${rule.interval}` : null,
		rule.count ? `COUNT=${rule.count}` : null,
		u ? `UNTIL=${u.getUTCFullYear()}${pad(u.getUTCMonth() + 1)}${pad(u.getUTCDate())}T${pad(u.getUTCHours())}${pad(u.getUTCMinutes())}${pad(u.getUTCSeconds())}Z` : null,
		rule.byWeekday && rule.byWeekday.length ? `BYDAY=${rule.byWeekday.map((d) => (typeof d === "string" ? d : `${d.ordinal}${d.day}`)).join(",")}` : null,
		rule.byMonthDay && rule.byMonthDay.length ? `BYMONTHDAY=${rule.byMonthDay.join(",")}` : null,
		rule.byMonth && rule.byMonth.length ? `BYMONTH=${rule.byMonth.join(",")}` : null,
		rule.weekStart ? `WKST=${rule.weekStart}` : null
	].filter(Boolean).join(";");
};

const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();

/**
 * Expand one event into its occurrences intersecting the range. Non-recurring
 * events yield at most one. Iteration is wall-time based in the display zone.
 */
export const expandRecurrence = (event, range, ctx) => {
	const allDay = event.allDay || false;

	if(!event.recurrence) {
		const isPoint = event.end.getTime() === event.start.getTime();

		if(event.start < range.end && (event.end > range.start || (isPoint && event.start >= range.start))) {
			return [{
				key: `${event.id}::${event.start.toISOString()}`,
				eventId: event.id,
				event,
				start: event.start,
				end: event.end,
				allDay,
				isRecurring: false
			}];
		}

		return [];
	}

	const rule = typeof event.recurrence === "string" ? parseRRuleString(event.recurrence, ctx.timeZone) : event.recurrence;
	const interval = Math.max(1, rule.interval || 1);
	const durationMs = event.end.getTime() - event.start.getTime();
	const zonedStart = new TZDate(event.start.getTime(), ctx.timeZone);
	const daySpan = Math.round(durationMs / 86400000);
	const wallDaySpan = daySpan > 0 && addDays(zonedStart, daySpan).getTime() === event.end.getTime() ? daySpan : null;
	const endFor = (start) => (wallDaySpan === null
		? new Date(start.getTime() + durationMs)
		: new Date(addDays(new TZDate(start.getTime(), ctx.timeZone), wallDaySpan).getTime()));
	const exTimes = new Set((rule.exDates || []).map((d) => d.getTime()));

	const weeklyDays = rule.freq === "weekly" && rule.byWeekday && rule.byWeekday.length
		? [...new Set(rule.byWeekday.map((d) => {
			if(typeof d !== "string") {
				throw EventCalendarRecurrenceError("BYDAY ordinal outside monthly/yearly");
			}

			return WEEKDAYS.indexOf(d);
		}))]
		: null;
	const monthlyByDay = (rule.freq === "monthly" || rule.freq === "yearly") && rule.byWeekday && rule.byWeekday.length ? rule.byWeekday : null;
	const weekStartIndex = WEEKDAYS.indexOf(rule.weekStart || "MO");
	const fromWeekStart = (day) => (day - weekStartIndex + 7) % 7;
	const validByMonth = (rule.byMonth || []).filter((m) => m >= 1 && m <= 12);
	const yearlyMonths = validByMonth.length > 0 ? [...new Set(validByMonth)].sort((a, b) => a - b) : [zonedStart.getMonth() + 1];
	const hasMonthDayParts = (rule.freq === "monthly" && Boolean((rule.byMonthDay && rule.byMonthDay.length) || monthlyByDay)) ||
		(rule.freq === "yearly" && Boolean((rule.byMonth && rule.byMonth.length) || (rule.byMonthDay && rule.byMonthDay.length) || monthlyByDay));
	const limitByMonth = rule.freq !== "yearly" && validByMonth.length > 0 ? validByMonth : null;
	const limitByMonthDay = rule.freq === "daily" && rule.byMonthDay && rule.byMonthDay.length ? rule.byMonthDay : null;
	const limitByWeekday = rule.freq === "daily" && rule.byWeekday && rule.byWeekday.length
		? rule.byWeekday.map((d) => WEEKDAYS.indexOf(typeof d === "string" ? d : d.day))
		: null;
	const hasLimits = Boolean(limitByMonth || limitByMonthDay || limitByWeekday);

	const passesLimits = (candidate) => {
		if(limitByMonth && !limitByMonth.includes(candidate.getMonth() + 1)) {
			return false;
		}

		if(limitByWeekday && !limitByWeekday.includes(candidate.getDay())) {
			return false;
		}

		if(limitByMonthDay) {
			const total = daysInMonth(candidate.getFullYear(), candidate.getMonth());
			const day = candidate.getDate();

			return limitByMonthDay.some((n) => (n < 0 ? total + 1 + n : n) === day);
		}

		return true;
	};

	const zonedDate = (year, month, day) => new TZDate(year, month, day, zonedStart.getHours(), zonedStart.getMinutes(), zonedStart.getSeconds(), zonedStart.getMilliseconds(), ctx.timeZone);

	const monthDays = (year, month) => {
		const total = daysInMonth(year, month);
		const byMonthDay = rule.byMonthDay && rule.byMonthDay.length
			? rule.byMonthDay.map((n) => (n < 0 ? total + 1 + n : n)).filter((n) => n >= 1 && n <= total)
			: null;
		const byDay = monthlyByDay
			? monthlyByDay.flatMap((entry) => {
				const day = typeof entry === "string" ? entry : entry.day;
				const ordinal = typeof entry === "string" ? 0 : entry.ordinal;
				const weekday = WEEKDAYS.indexOf(day);
				const matches = Array.from({ length: total }, (_, i) => i + 1).filter((d) => new Date(year, month, d).getDay() === weekday);

				if(ordinal === 0) {
					return matches;
				}

				const picked = ordinal > 0 ? matches[ordinal - 1] : matches[matches.length + ordinal];

				return picked === undefined ? [] : [picked];
			})
			: null;
		const days = (() => {
			if(byDay) {
				return byMonthDay ? byMonthDay.filter((n) => byDay.includes(n)) : byDay;
			}

			return byMonthDay || [Math.min(zonedStart.getDate(), total)];
		})();

		return [...new Set(days)].sort((a, b) => a - b);
	};

	const periodCandidates = (period) => {
		if(rule.freq === "daily") {
			return [addDays(zonedStart, period * interval)];
		}

		if(rule.freq === "weekly") {
			const base = addWeeks(zonedStart, period * interval);

			if(!weeklyDays) {
				return [base];
			}

			const baseOffset = fromWeekStart(base.getDay());

			return Array.from({ length: 7 }, (_, offset) => addDays(base, offset - baseOffset))
				.filter((candidate) => weeklyDays.includes(candidate.getDay()) && candidate.getTime() >= zonedStart.getTime());
		}

		if(rule.freq === "monthly") {
			const anchor = addMonths(zonedStart, period * interval);
			const year = anchor.getFullYear();
			const month = anchor.getMonth();

			return monthDays(year, month).map((day) => zonedDate(year, month, day)).filter((c) => c.getTime() >= zonedStart.getTime());
		}

		const year = addYears(zonedStart, period * interval).getFullYear();

		return yearlyMonths.flatMap((month) => monthDays(year, month - 1).map((day) => zonedDate(year, month - 1, day)))
			.filter((c) => c.getTime() >= zonedStart.getTime());
	};

	const candidatesFor = (period) => (hasLimits ? periodCandidates(period).filter(passesLimits) : periodCandidates(period));

	const periodEdge = (period, edge) => {
		if(rule.freq === "daily") {
			return addDays(zonedStart, period * interval);
		}

		if(rule.freq === "weekly") {
			const base = addWeeks(zonedStart, period * interval);

			if(!weeklyDays) {
				return base;
			}

			return addDays(base, (edge === "first" ? 0 : 6) - fromWeekStart(base.getDay()));
		}

		if(rule.freq === "monthly") {
			const anchor = addMonths(zonedStart, period * interval);
			const year = anchor.getFullYear();
			const month = anchor.getMonth();

			return zonedDate(year, month, edge === "first" ? 1 : daysInMonth(year, month));
		}

		const year = addYears(zonedStart, period * interval).getFullYear();
		const month = (edge === "first" ? yearlyMonths[0] : yearlyMonths[yearlyMonths.length - 1]) - 1;

		return zonedDate(year, month, edge === "first" ? 1 : daysInMonth(year, month));
	};

	const aheadMs = range.start.getTime() - durationMs - zonedStart.getTime();
	const stepMs = PERIOD_MS[rule.freq] * interval;
	let startPeriod = aheadMs > 0 ? Math.max(0, Math.floor(aheadMs / stepMs) - 2) : 0;

	while(periodEdge(startPeriod, "last").getTime() + durationMs <= range.start.getTime()) {
		startPeriod += 1;
	}

	let index = 0;

	if(startPeriod > 0) {
		if(hasMonthDayParts || hasLimits) {
			index = Array.from({ length: startPeriod }, (_, period) => candidatesFor(period).length).reduce((a, b) => a + b, 0);
		} else if(weeklyDays) {
			const anchorOffset = fromWeekStart(zonedStart.getDay());
			const firstWeek = weeklyDays.filter((d) => fromWeekStart(d) >= anchorOffset).length;

			index = firstWeek + (startPeriod - 1) * weeklyDays.length;
		} else {
			index = startPeriod;
		}
	}

	const occurrences = [];

	const pushIfVisible = (rawStart) => {
		const start = new Date(rawStart.getTime());

		if(exTimes.has(start.getTime())) {
			return;
		}

		const end = endFor(start);

		if(start < range.end && end > range.start) {
			occurrences.push({
				key: `${event.id}::${start.toISOString()}`,
				eventId: event.id,
				event,
				start,
				end,
				allDay,
				isRecurring: true,
				recurrenceIndex: index
			});
		}
	};

	let iterations = 0;
	let period = startPeriod;
	let ended = false;

	while(!ended && iterations < MAX_ITERATIONS && occurrences.length < MAX_OCCURRENCES) {
		iterations += 1;

		const earliest = periodEdge(period, "first");

		if((rule.count !== undefined && index >= rule.count) || earliest.getTime() >= range.end.getTime() ||
			(rule.until && earliest.getTime() > rule.until.getTime())) {
			break;
		}

		const candidates = candidatesFor(period);

		for(const candidate of candidates) {
			if((rule.count !== undefined && index >= rule.count) || (rule.until && candidate.getTime() > rule.until.getTime())) {
				ended = true;
				break;
			}

			pushIfVisible(candidate);
			index += 1;

			if(occurrences.length >= MAX_OCCURRENCES) {
				ended = true;
				break;
			}
		}

		period += 1;
	}

	if(rule.rDates && rule.rDates.length) {
		const seen = new Set(occurrences.map((o) => o.start.getTime()));

		rule.rDates.forEach((rDate) => {
			const start = new Date(rDate.getTime());

			if(seen.has(start.getTime()) || exTimes.has(start.getTime())) {
				return;
			}

			const end = endFor(start);

			if(start >= range.end || end <= range.start) {
				return;
			}

			seen.add(start.getTime());
			occurrences.push({
				key: `${event.id}::${start.toISOString()}`,
				eventId: event.id,
				event,
				start,
				end,
				allDay,
				isRecurring: true,
				recurrenceIndex: index
			});
			index += 1;
		});

		occurrences.sort((a, b) => a.start.getTime() - b.start.getTime());
	}

	return occurrences;
};

/* ---------------------------------------------------------------- segmentation */

/**
 * Split an occurrence into per-day segments clamped to the range. Exclusive
 * end; a zero-duration event emits one segment.
 */
export const segmentOccurrence = (occurrence, range, timeZone) => {
	const occStart = occurrence.start;
	const occEnd = occurrence.end;
	const isZeroLength = occEnd.getTime() === occStart.getTime();
	const clampStart = occStart > range.start ? occStart : range.start;
	const clampEnd = occEnd < range.end ? occEnd : range.end;

	if(clampEnd < clampStart || (clampEnd.getTime() === clampStart.getTime() && !isZeroLength)) {
		return [];
	}

	const segments = [];
	let cursor = zonedStartOfDay(clampStart, timeZone);

	while(cursor < clampEnd || (isZeroLength && segments.length === 0)) {
		const next = zonedStartOfDay(addDays(toZoned(cursor, timeZone), 1), timeZone);
		const segStart = clampStart > cursor ? clampStart : cursor;
		const segEnd = clampEnd < next ? clampEnd : next;
		const emptySeg = segEnd.getTime() <= segStart.getTime();

		if(!emptySeg || isZeroLength) {
			const isStart = segStart.getTime() === occStart.getTime();
			const isEnd = segEnd.getTime() === occEnd.getTime();

			segments.push({
				occurrence,
				day: cursor,
				isStart,
				isEnd,
				continuesBefore: !isStart,
				continuesAfter: !isEnd,
				startMin: occurrence.allDay ? undefined : differenceInMinutes(segStart, cursor),
				endMin: occurrence.allDay ? undefined : Math.max(differenceInMinutes(segEnd, cursor), differenceInMinutes(segStart, cursor))
			});
		}

		if(isZeroLength) {
			break;
		}

		cursor = next;
	}

	return segments;
};

/** True when an event spans more than the length of the day it starts on. */
export const spansMultipleDays = (occ, timeZone) => {
	const dayStart = startOfDay(timeZone ? toZoned(occ.start, timeZone) : occ.start);
	const nextDayStart = startOfDay(addDays(dayStart, 1));

	return occ.end.getTime() - occ.start.getTime() > nextDayStart.getTime() - dayStart.getTime();
};

/** True when the occurrence renders as a bar (all-day row / month lanes). */
export const isBarOccurrence = (occurrence, timeZone) => occurrence.allDay || spansMultipleDays(occurrence, timeZone);

/**
 * Google-style overlap packing for one day's timed segments. Mutates
 * column/columnCount/columnSpan on the segments in place.
 */
export const packTimedSegments = (segments) => {
	if(segments.length === 0) {
		return;
	}

	const items = segments
		.map((seg) => {
			const startMin = seg.startMin === undefined ? 0 : seg.startMin;
			const endMin = seg.endMin === undefined ? startMin : seg.endMin;

			return { seg, startMin, effEnd: Math.max(endMin, startMin + MIN_PACK_SLOT) };
		})
		.sort((a, b) => a.startMin - b.startMin || b.effEnd - b.startMin - (a.effEnd - a.startMin) ||
			a.seg.occurrence.key.localeCompare(b.seg.occurrence.key));

	const clusters = [];
	let clusterEnd = -Infinity;

	items.forEach((item) => {
		if(item.startMin >= clusterEnd) {
			clusters.push([]);
			clusterEnd = -Infinity;
		}

		clusters[clusters.length - 1].push(item);
		clusterEnd = Math.max(clusterEnd, item.effEnd);
	});

	clusters.forEach((cluster) => {
		const colEnds = [];
		const byColumn = new Map();

		cluster.forEach((item) => {
			const found = colEnds.findIndex((end) => end <= item.startMin);
			const col = found === -1 ? colEnds.length : found;

			if(found === -1) {
				colEnds.push(0);
			}

			colEnds[col] = item.effEnd;
			item.seg.column = col;
			byColumn.set(col, (byColumn.get(col) || []).concat([item]));
		});

		const columnCount = colEnds.length;

		cluster.forEach((item) => {
			const col = item.seg.column || 0;
			let span = 1;

			while(col + span < columnCount) {
				const blocked = (byColumn.get(col + span) || []).some((o) => o.startMin < item.effEnd && o.effEnd > item.startMin);

				if(blocked) {
					break;
				}

				span += 1;
			}

			item.seg.columnCount = columnCount;
			item.seg.columnSpan = span;
		});
	});
};

/**
 * The laned month-row bars for one week: consecutive-day segments of an
 * occurrence merge into ONE bar stacked into lanes. Returns NEW segments.
 */
export const packWeekRowLanes = (segments, rowIndex, rowStart, timeZone) => {
	const merged = new Map();

	segments.forEach((seg) => {
		const dayIndex = Math.round((zonedStartOfDay(seg.day, timeZone).getTime() - zonedStartOfDay(rowStart, timeZone).getTime()) / 86400000);
		const bar = { seg, colStart: Math.max(0, Math.min(6, dayIndex)), colSpan: 1, isStart: seg.isStart, isEnd: seg.isEnd, lane: 0 };
		const existing = merged.get(seg.occurrence.key);

		if(existing) {
			const start = Math.min(existing.colStart, bar.colStart);
			const end = Math.max(existing.colStart + existing.colSpan, bar.colStart + bar.colSpan);

			existing.colStart = start;
			existing.colSpan = end - start;
			existing.isStart = existing.isStart || bar.isStart;
			existing.isEnd = existing.isEnd || bar.isEnd;
		} else {
			merged.set(seg.occurrence.key, bar);
		}
	});

	const rowBars = Array.from(merged.values()).sort((a, b) => a.colStart - b.colStart || b.colSpan - a.colSpan ||
		a.seg.occurrence.key.localeCompare(b.seg.occurrence.key));
	const lanes = [];

	rowBars.forEach((bar) => {
		const covered = Array.from({ length: bar.colSpan }, (_, i) => bar.colStart + i);
		let lane = 0;

		while(lanes[lane] && covered.some((c) => lanes[lane][c])) {
			lane += 1;
		}

		lanes[lane] = lanes[lane] || new Array(7).fill(false);
		covered.forEach((c) => {
			lanes[lane][c] = true;
		});
		bar.lane = lane;
	});

	return rowBars.map((bar) => Object.assign({}, bar.seg, {
		isStart: bar.isStart,
		isEnd: bar.isEnd,
		continuesBefore: !bar.isStart,
		continuesAfter: !bar.isEnd,
		lane: bar.lane,
		rowIndex,
		colStart: bar.colStart,
		colSpan: bar.colSpan
	}));
};

export const defaultEventOrder = (a, b) => a.start.getTime() - b.start.getTime() ||
	b.end.getTime() - b.start.getTime() - (a.end.getTime() - a.start.getTime()) ||
	a.key.localeCompare(b.key);

/**
 * Expand, segment and pack every event over the visible range: the sorted
 * occurrences, per-day buckets (allDay bars / timed) and laned week rows.
 */
export const buildEventIndex = (events, visibleRange, opts) => {
	const { timeZone, weekStartsOn } = opts;
	const order = opts.eventOrder || defaultEventOrder;
	const overrideTimes = new Map();

	events.forEach((event) => {
		if(!event.recurringEventId || !event.originalStart) {
			return;
		}

		const times = overrideTimes.get(event.recurringEventId) || new Set();

		times.add(event.originalStart.getTime());
		overrideTimes.set(event.recurringEventId, times);
	});

	const occurrences = events.flatMap((event) => {
		const replaced = overrideTimes.get(event.id);
		const custom = opts.getOccurrences ? opts.getOccurrences(event, visibleRange, { timeZone }) : null;

		if(custom) {
			return custom.flatMap((occ, i) => {
				if((replaced && replaced.has(occ.start.getTime())) || !rangesIntersect(occ, visibleRange)) {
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
	}).sort(order);

	const byDay = new Map();
	const barSegmentsByRow = new Map();
	const firstRowStart = startOfWeek(toZoned(visibleRange.start, timeZone), { weekStartsOn });

	occurrences.forEach((occurrence) => {
		const bar = isBarOccurrence(occurrence, timeZone);

		segmentOccurrence(occurrence, visibleRange, timeZone).forEach((seg) => {
			const key = getDayKey(seg.day, timeZone);
			const bucket = byDay.get(key) || { allDay: [], timed: [] };

			byDay.set(key, bucket);

			if(bar) {
				bucket.allDay.push(seg);

				const rowIndex = Math.floor(differenceInCalendarDays(toZoned(seg.day, timeZone), firstRowStart) / 7);

				barSegmentsByRow.set(rowIndex, (barSegmentsByRow.get(rowIndex) || []).concat([seg]));
			} else {
				bucket.timed.push(seg);
			}
		});
	});

	byDay.forEach((bucket) => packTimedSegments(bucket.timed));

	const weekRows = Array.from(barSegmentsByRow.entries()).map(([rowIndex, segs]) => {
		const rowStart = addWeeks(firstRowStart, rowIndex);

		return { rowIndex, rowStart, bars: packWeekRowLanes(segs, rowIndex, rowStart, timeZone) };
	}).sort((a, b) => a.rowIndex - b.rowIndex);

	return { occurrences, byDay, weekRows };
};

/** Cache key for a range; cheap string compare. */
export const getRangeKey = (range) => `${range.start.getTime()}-${range.end.getTime()}`;

/** Depth-first flatten of the resource tree (parents included). */
export const flattenResources = (resources, depth = 0) => resources.flatMap((resource) => [{ resource, depth }]
	.concat(resource.children && resource.children.length ? flattenResources(resource.children, depth + 1) : []));

const DEFAULT_WEEKEND_DAYS = [0, 6];

/** Whether a day is an off (non-working) day in the display zone. */
export const resolveOffDay = (day, timeZone, config, defaultWeekendDays) => {
	if(!config) {
		return false;
	}

	const resolved = config === true ? {} : config;
	const weekendDays = resolved.weekendDays || defaultWeekendDays || DEFAULT_WEEKEND_DAYS;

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

/* ------------------------------------------------------------------------ i18n */

const DEFAULT_LABELS = {
	today: "Today",
	previous: "Previous",
	next: "Next",
	addEvent: "Add event",
	allDay: "All day",
	more: (count) => `+${count} more`,
	noEvents: "No events",
	loading: "Loading events",
	event: "event",
	events: (count) => (count === 1 ? "1 event" : `${count} events`),
	selectView: "Select view",
	week: (weekNumber) => `W${weekNumber}`,
	resources: "Resources",
	goToDate: "Go to date",
	dropNotAllowed: "Can't place here",
	continues: "continues",
	timeFrom: (time) => `From ${time}`,
	timeUntil: (time) => `Until ${time}`,
	viewShortcuts: { month: "M", week: "W", day: "D", days: "5", agenda: "A", resource: "G" },
	toggleDayEvents: (count) => (count === 1 ? "1 event" : `${count} events`),
	eventDetails: (title) => title,
	moreCompact: (count) => `+${count}`,
	timeRange: (from, to) => `${from} - ${to}`
};

const DEFAULT_VIEW_NAMES = {
	month: "Month",
	week: "Week",
	day: "Day",
	days: (count) => (count === 1 ? "1 day" : `${count} days`),
	agenda: "Agenda",
	resource: "Time Grid"
};

const DEFAULT_FORMATS = {
	monthTitle: "MMMM yyyy",
	weekTitle: undefined,
	dayTitle: "EEEE, MMMM d, yyyy",
	agendaTitle: undefined,
	monthDayHeader: "EEE",
	monthDayHeaderNarrow: "EEEEE",
	timeGridDayHeader: "EEE d",
	agendaDayHeader: "EEEE, MMMM d",
	agendaDayNumber: "d",
	agendaWeekday: "EEE",
	moreDayHeader: "EEEE, MMMM d",
	monthCellAriaLabel: "PPPP",
	dayAria: "PPPP",
	resourceTitle: undefined,
	timeGutter: "h a",
	timeGutterMinute: "h:mm a",
	eventTime: "h:mm a",
	monthCellDay: "d"
};

/** Default formatters bound to a config's labels/formats (so format overrides flow in). */
const makeDefaultFunctions = (cfg) => ({
	formatTitle: (view, { date, activeRange, locale }) => {
		const opts = { locale };

		if(view === "month") {
			return format(date, cfg.formats.monthTitle, opts);
		}

		if(view === "resource") {
			return format(date, cfg.formats.resourceTitle || cfg.formats.dayTitle, opts);
		}

		if(view === "day") {
			return format(date, cfg.formats.dayTitle, opts);
		}

		if(view === "week" && cfg.formats.weekTitle) {
			return format(date, cfg.formats.weekTitle, opts);
		}

		if(view === "agenda" && cfg.formats.agendaTitle) {
			return format(date, cfg.formats.agendaTitle, opts);
		}

		const rangeEnd = subMilliseconds(activeRange.end, 1);
		const start = activeRange.start;

		if(isSameMonth(start, rangeEnd)) {
			return `${format(start, "MMMM d", opts)} - ${format(rangeEnd, "d, yyyy", opts)}`;
		}

		if(isSameYear(start, rangeEnd)) {
			return `${format(start, "MMM d", opts)} - ${format(rangeEnd, "MMM d, yyyy", opts)}`;
		}

		return `${format(start, "MMM d, yyyy", opts)} - ${format(rangeEnd, "MMM d, yyyy", opts)}`;
	},
	formatEventTime: (start, end, allDay, opts) => {
		if(allDay) {
			return cfg.labels.allDay;
		}

		const fmt = cfg.formats.eventTime;
		const lastInstant = end.getTime() - 1 >= start.getTime() ? subMilliseconds(end, 1) : start;

		if(format(start, "yyyy-MM-dd") !== format(lastInstant, "yyyy-MM-dd")) {
			return `${format(start, `MMM d, ${fmt}`, opts)} - ${format(end, `MMM d, ${fmt}`, opts)}`;
		}

		return `${format(start, fmt, opts)} - ${format(end, fmt, opts)}`;
	},
	formatDayRange: (range, opts) => {
		const rangeEnd = subMilliseconds(range.end, 1);

		return `${format(range.start, "MMM d", opts)} - ${format(rangeEnd, "MMM d", opts)}`;
	}
});

export const DEFAULT_EVENT_CALENDAR_I18N = {
	labels: DEFAULT_LABELS,
	viewNames: DEFAULT_VIEW_NAMES,
	formats: DEFAULT_FORMATS,
	functions: makeDefaultFunctions({ labels: DEFAULT_LABELS, formats: DEFAULT_FORMATS })
};

/**
 * Merge i18n overrides per nested section; default functions are re-bound to
 * the merged labels/formats, explicit `functions` overrides still win.
 */
export const mergeEventCalendarI18n = (overrides) => {
	if(!overrides) {
		return DEFAULT_EVENT_CALENDAR_I18N;
	}

	const labels = Object.assign({}, DEFAULT_LABELS, overrides.labels);
	const viewNames = Object.assign({}, DEFAULT_VIEW_NAMES, overrides.viewNames);
	const formats = Object.assign({}, DEFAULT_FORMATS, overrides.formats);

	return {
		labels,
		viewNames,
		formats,
		functions: Object.assign({}, makeDefaultFunctions({ labels, formats }), overrides.functions)
	};
};
