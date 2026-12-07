/**
 * reui/filters.date.js — date values for Filters. A date filter value is NOT a
 * `Date`: `{ date: "yyyy-MM-dd" }` for an absolute day, `{ relative: { unit,
 * offset } }` for a token re-resolved on every read, plus an optional `time`.
 * Ported from ReUI (https://reui.io/docs/components/filters, MIT, Keenthemes).
 */

import { addDays, addMonths, addWeeks, addYears, format, isValid, parse, startOfDay } from "date-fns";

export const FILTER_DATE_FORMAT = "yyyy-MM-dd";

export const RELATIVE_TODAY = Object.freeze({ unit: "day", offset: 0 });
export const RELATIVE_TOMORROW = Object.freeze({ unit: "day", offset: 1 });
export const RELATIVE_YESTERDAY = Object.freeze({ unit: "day", offset: -1 });
export const RELATIVE_NEXT_WEEK = Object.freeze({ unit: "week", offset: 1 });

const ADD = { day: addDays, week: addWeeks, month: addMonths, year: addYears };

/** A relative token resolved against `now` (start of day). */
export const applyFilterRelative = (relative, now) => (ADD[relative.unit] || addYears)(startOfDay(now), relative.offset);

/** A value resolved to a `Date`, or null. */
export const resolveFilterDate = (value, now = new Date()) => {
	if(!value) {
		return null;
	}

	if(value.relative) {
		return applyFilterRelative(value.relative, now);
	}

	if(value.date) {
		const parsed = parse(value.date, FILTER_DATE_FORMAT, now);

		return isValid(parsed) ? parsed : null;
	}

	return null;
};

/** An absolute value for one day, with an optional `HH:mm`. */
export const toFilterDateValue = (date, time) => {
	const value = { date: format(date, FILTER_DATE_FORMAT) };

	if(time) {
		value.time = time;
	}

	return value;
};

const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

const EXPLICIT_FORMATS = ["yyyy-MM-dd", "MM/dd/yyyy", "M/d/yyyy", "dd/MM/yyyy", "MMMM d, yyyy", "MMM d, yyyy", "MMMM d", "MMM d", "d MMMM yyyy", "d MMM yyyy"];

const parseWeekday = (input, now) => {
	const weekday = input.match(/^(?:(next|last|this) )?([a-z]+)$/);
	const index = weekday ? WEEKDAYS.indexOf(weekday[2]) : -1;

	if(index === -1) {
		return null;
	}

	const delta = index - startOfDay(now).getDay();

	if(weekday[1] === "last") {
		return { relative: { unit: "day", offset: delta >= 0 ? delta - 7 : delta } };
	}

	return { relative: { unit: "day", offset: delta <= 0 ? delta + 7 : delta } };
};

/**
 * Parses a typed phrase ("today", "in 3 days", "next tuesday", "2026-08-14",
 * "Aug 14"), or null. Relative phrasing gives a relative value.
 */
export const parseFilterDate = (text, now = new Date()) => {
	const input = text.trim().toLowerCase().replace(/\s+/g, " ");

	if(!input) {
		return null;
	}

	if(input === "today" || input === "now") {
		return { relative: RELATIVE_TODAY };
	}

	if(input === "tomorrow") {
		return { relative: RELATIVE_TOMORROW };
	}

	if(input === "yesterday") {
		return { relative: RELATIVE_YESTERDAY };
	}

	const nextLast = input.match(/^(next|last|this) (day|week|month|year)$/);

	if(nextLast) {
		const direction = { next: 1, last: -1, this: 0 }[nextLast[1]];

		return { relative: { unit: nextLast[2], offset: direction } };
	}

	const counted = input.match(/^(?:in )?(\d+) (day|week|month|year)s?(?: ago)?$/);

	if(counted) {
		const magnitude = Number.parseInt(counted[1], 10);

		return { relative: { unit: counted[2], offset: input.endsWith("ago") ? -magnitude : magnitude } };
	}

	const weekday = parseWeekday(input, now);

	if(weekday) {
		return weekday;
	}

	const parsed = EXPLICIT_FORMATS.map((pattern) => parse(input, pattern, now)).find(isValid);

	return parsed ? toFilterDateValue(parsed) : null;
};

/** Human wording: relative values keep their phrase, absolute ones are formatted. */
export const formatFilterDate = (value, now = new Date(), pattern = "MMM d, yyyy") => {
	if(!value) {
		return "";
	}

	if(value.relative) {
		const unit = value.relative.unit;
		const offset = value.relative.offset;

		if(unit === "day" && offset === 0) {
			return "today";
		}

		if(unit === "day" && offset === 1) {
			return "tomorrow";
		}

		if(unit === "day" && offset === -1) {
			return "yesterday";
		}

		const plural = Math.abs(offset) === 1 ? unit : `${unit}s`;

		if(offset > 0) {
			return `in ${offset} ${plural}`;
		}

		return offset < 0 ? `${Math.abs(offset)} ${plural} ago` : `this ${unit}`;
	}

	const resolved = resolveFilterDate(value, now);

	if(!resolved) {
		return "";
	}

	const day = format(resolved, pattern);

	return value.time ? `${day} ${value.time}` : day;
};

export const isFilterTime = (time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
