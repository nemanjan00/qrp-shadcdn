/**
 * reui/gantt.recurrence.js — the Gantt's RRULE subset: parse/format a rule
 * line and expand one event into the occurrences that intersect a range.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { TZDate } from "@date-fns/tz";
import { addDays, addMonths, addWeeks, addYears } from "date-fns";

/** Guard: max occurrences per event per expansion. */
export const MAX_OCCURRENCES = 1000;

const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const DAY_MS = 86400000;
const HOUR_MS = 3600000;

/**
 * An Error named "GanttRecurrenceError" for a rule part the subset does not
 * implement (plug `getOccurrences` for a full engine).
 *
 * @param {string} part
 * @returns {Error}
 */
export const GanttRecurrenceError = (part) => {
	const error = new Error(`Unsupported recurrence part: ${part}. Use the getOccurrences prop to plug a full RRULE engine for exotic rules.`);

	error.name = "GanttRecurrenceError";

	return error;
};

const parseRRuleDate = (value, timeZone) => {
	// RFC 5545 basic formats: YYYYMMDD or YYYYMMDDTHHMMSS(Z)
	const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value);

	if(!match) {
		throw GanttRecurrenceError(`UNTIL=${value}`);
	}

	const y = match[1];
	const m = match[2];
	const d = match[3];
	const hh = match[4] || "23";
	const mm = match[5] || "59";
	const ss = match[6] || "59";
	const z = match[7];
	// Floating (non-Z) boundaries resolve in the DISPLAY zone when known.
	const date = !z && timeZone
		? new TZDate(+y, +m - 1, +d, +hh, +mm, +ss, timeZone)
		: new Date(`${y}-${m}-${d}T${hh}:${mm}:${ss}${z ? "Z" : ""}`);

	if(Number.isNaN(date.getTime())) {
		throw GanttRecurrenceError(`UNTIL=${value}`);
	}

	return new Date(date.getTime());
};

const FREQS = ["daily", "weekly", "monthly", "yearly"];

const parsePair = (rule, pair, timeZone) => {
	const parts = pair.split("=");
	const key = (parts[0] || "").toUpperCase();
	const value = parts[1] === undefined ? "" : parts[1];

	if(key === "FREQ") {
		const freq = value.toLowerCase();

		if(!FREQS.includes(freq)) {
			throw GanttRecurrenceError(`FREQ=${value}`);
		}

		return Object.assign(rule, { freq });
	}

	if(key === "INTERVAL") {
		return Object.assign(rule, { interval: Math.max(1, parseInt(value, 10) || 1) });
	}

	if(key === "COUNT") {
		return Object.assign(rule, { count: Math.max(1, parseInt(value, 10) || 1) });
	}

	if(key === "UNTIL") {
		return Object.assign(rule, { until: parseRRuleDate(value, timeZone) });
	}

	if(key === "BYDAY") {
		return Object.assign(rule, {
			byWeekday: value.split(",").map((token) => {
				const match = /^(-?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(token.trim());

				if(!match) {
					throw GanttRecurrenceError(`BYDAY=${token}`);
				}

				return match[1] ? { day: match[2], ordinal: parseInt(match[1], 10) } : match[2];
			})
		});
	}

	if(key === "BYMONTHDAY") {
		return Object.assign(rule, { byMonthDay: value.split(",").map((v) => parseInt(v, 10)) });
	}

	if(key === "BYMONTH") {
		return Object.assign(rule, { byMonth: value.split(",").map((v) => parseInt(v, 10)) });
	}

	if(key === "WKST") {
		if(!WEEKDAYS.includes(value)) {
			throw GanttRecurrenceError(`WKST=${value}`);
		}

		return Object.assign(rule, { weekStart: value });
	}

	throw GanttRecurrenceError(key || pair);
};

/**
 * Parse a raw RRULE line (with or without "RRULE:") into the structured subset.
 *
 * @param {string} input
 * @param {string} [timeZone] zone a floating UNTIL resolves in
 * @returns {object} GanttRecurrenceRule
 */
export const parseRRuleString = (input, timeZone) => {
	const body = input.trim().replace(/^RRULE:/i, "");
	const rule = body.split(";").filter(Boolean).reduce((acc, pair) => parsePair(acc, pair, timeZone), {});

	if(!rule.freq) {
		throw GanttRecurrenceError("missing FREQ");
	}

	return rule;
};

const pad = (n) => String(n).padStart(2, "0");

/**
 * Serialize the structured subset back to an RRULE line (without prefix).
 *
 * @param {object} rule
 * @returns {string}
 */
export const formatRRuleString = (rule) => {
	const parts = [`FREQ=${rule.freq.toUpperCase()}`];

	if(rule.interval && rule.interval > 1) {
		parts.push(`INTERVAL=${rule.interval}`);
	}

	if(rule.count) {
		parts.push(`COUNT=${rule.count}`);
	}

	if(rule.until) {
		const u = rule.until;

		parts.push(`UNTIL=${u.getUTCFullYear()}${pad(u.getUTCMonth() + 1)}${pad(u.getUTCDate())}T${pad(u.getUTCHours())}${pad(u.getUTCMinutes())}${pad(u.getUTCSeconds())}Z`);
	}

	if(rule.byWeekday && rule.byWeekday.length) {
		parts.push(`BYDAY=${rule.byWeekday.map((d) => (typeof d === "string" ? d : `${d.ordinal}${d.day}`)).join(",")}`);
	}

	if(rule.byMonthDay && rule.byMonthDay.length) {
		parts.push(`BYMONTHDAY=${rule.byMonthDay.join(",")}`);
	}

	if(rule.byMonth && rule.byMonth.length) {
		parts.push(`BYMONTH=${rule.byMonth.join(",")}`);
	}

	if(rule.weekStart) {
		parts.push(`WKST=${rule.weekStart}`);
	}

	return parts.join(";");
};

const resolveRule = (recurrence, timeZone) => (typeof recurrence === "string" ? parseRRuleString(recurrence, timeZone) : recurrence);

const advanceBy = (rule, interval) => (from, steps) => {
	if(rule.freq === "daily") {
		return addDays(from, steps * interval);
	}

	if(rule.freq === "weekly") {
		return addWeeks(from, steps * interval);
	}

	if(rule.freq === "monthly") {
		return addMonths(from, steps * interval);
	}

	return addYears(from, steps * interval);
};

const STEP_HOURS = { daily: 24, weekly: 7 * 24, monthly: 31 * 24, yearly: 366 * 24 };

const visibleSpan = (start, end, range) => (end.getTime() === start.getTime()
	? start >= range.start && start < range.end
	: start < range.end && end > range.start);

/**
 * Expand one event into its occurrences intersecting the range. Non-recurring
 * events yield at most one occurrence; recurrence iterates wall time in the
 * display zone (DST-safe).
 *
 * @param {object} event GanttEvent
 * @param {{start: Date, end: Date}} range
 * @param {{timeZone: string}} ctx
 * @returns {object[]} GanttOccurrence[]
 */
export const expandRecurrence = (event, range, ctx) => {
	const allDay = event.allDay || false;

	if(!event.recurrence) {
		// half-open, except a zero-length milestone on the range start stays visible
		if(visibleSpan(event.start, event.end, range)) {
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

	const rule = resolveRule(event.recurrence, ctx.timeZone);

	if(rule.byMonthDay && rule.byMonthDay.length) {
		throw GanttRecurrenceError("BYMONTHDAY");
	}

	if(rule.byMonth && rule.byMonth.length) {
		throw GanttRecurrenceError("BYMONTH");
	}

	if(rule.byWeekday && rule.byWeekday.length && rule.freq !== "weekly") {
		throw GanttRecurrenceError("BYDAY outside FREQ=WEEKLY");
	}

	const interval = Math.max(1, rule.interval || 1);
	const durationMs = event.end.getTime() - event.start.getTime();
	const zonedStart = new TZDate(event.start.getTime(), ctx.timeZone);
	const exTimes = new Set((rule.exDates || []).map((d) => d.getTime()));
	const weeklyDays = rule.freq === "weekly" && rule.byWeekday && rule.byWeekday.length
		? rule.byWeekday.map((d) => {
			if(typeof d !== "string") {
				throw GanttRecurrenceError("BYDAY ordinal outside monthly/yearly");
			}

			return WEEKDAYS.indexOf(d);
		})
		: null;
	const perStep = weeklyDays ? weeklyDays.length : 1;
	const advance = advanceBy(rule, interval);
	const occurrences = [];
	const cursor = { at: zonedStart, index: 0, produced: 0 };

	// Fast-forward (daily/weekly only: monthly/yearly clamp, so a jump would
	// land elsewhere than single steps) past periods wholly before the range.
	const canFastForward = rule.freq === "daily" || rule.freq === "weekly";
	const weekSlackMs = weeklyDays ? 6 * DAY_MS : 0;
	const maxStepMs = STEP_HOURS[rule.freq] * HOUR_MS * interval + HOUR_MS;

	[0, 1].forEach(() => {
		if(!canFastForward) {
			return;
		}

		const gap = range.start.getTime() - durationMs - weekSlackMs - cursor.at.getTime();
		const skip = Math.floor(gap / maxStepMs);

		if(skip > 0) {
			cursor.at = advance(cursor.at, skip);
			cursor.index += skip * perStep;
		}
	});

	const beforeRange = () => !(rule.until && cursor.at.getTime() > rule.until.getTime()) &&
		cursor.at.getTime() + durationMs + weekSlackMs < range.start.getTime();

	for(let guard = 0; guard < 10000 && beforeRange(); guard += 1) {
		cursor.at = advance(cursor.at, 1);
		cursor.index += perStep;
	}

	if(weeklyDays && cursor.index > 0) {
		cursor.index -= weeklyDays.filter((day) => day < zonedStart.getDay()).length;
	}

	const pushIfVisible = (rawStart) => {
		const start = new Date(rawStart.getTime());

		if(exTimes.has(start.getTime())) {
			return;
		}

		const end = new Date(start.getTime() + durationMs);

		if(visibleSpan(start, end, range)) {
			occurrences.push({
				key: `${event.id}::${start.toISOString()}`,
				eventId: event.id,
				event,
				start,
				end,
				allDay,
				isRecurring: true,
				recurrenceIndex: cursor.index
			});
		}
	};

	const exhausted = () => (rule.count !== undefined && cursor.index >= rule.count) || cursor.produced >= MAX_OCCURRENCES;

	const emitWeek = () => {
		[0, 1, 2, 3, 4, 5, 6].forEach((d) => {
			const candidate = addDays(cursor.at, d - cursor.at.getDay());

			if(!weeklyDays.includes(candidate.getDay()) || candidate.getTime() < zonedStart.getTime()) {
				return;
			}

			if((rule.until && candidate.getTime() > rule.until.getTime()) || exhausted()) {
				return;
			}

			pushIfVisible(candidate);
			cursor.produced += 1;
			cursor.index += 1;
		});
	};

	const pastHorizon = () => {
		const horizonMs = weeklyDays ? addDays(cursor.at, -cursor.at.getDay()).getTime() : cursor.at.getTime();

		return horizonMs >= range.end.getTime() && rule.count === undefined;
	};

	while(cursor.produced < MAX_OCCURRENCES) {
		if((rule.until && cursor.at.getTime() > rule.until.getTime()) ||
			(rule.count !== undefined && cursor.index >= rule.count) || pastHorizon()) {
			break;
		}

		if(weeklyDays) {
			emitWeek();
		} else {
			pushIfVisible(cursor.at);
			cursor.produced += 1;
			cursor.index += 1;
		}

		cursor.at = advance(cursor.at, 1);
	}

	if(rule.rDates && rule.rDates.length) {
		const seen = new Set(occurrences.map((o) => o.start.getTime()));

		rule.rDates.forEach((rDate) => {
			const start = new Date(rDate.getTime());

			if(seen.has(start.getTime()) || exTimes.has(start.getTime())) {
				return;
			}

			const end = new Date(start.getTime() + durationMs);

			if(!visibleSpan(start, end, range)) {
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
				recurrenceIndex: cursor.index
			});
			cursor.index += 1;
		});
		occurrences.sort((a, b) => a.start.getTime() - b.start.getTime());
	}

	return occurrences;
};
