/**
 * reui/gantt.i18n.js — the Gantt's labels, date-fns formats and formatting
 * functions, plus `mergeGanttI18n` for partial overrides.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { format, isSameMonth, isSameYear, subMilliseconds } from "date-fns";

const DEFAULT_LABELS = {
	today: "Today",
	previous: "Previous",
	next: "Next",
	addEvent: "Add event",
	addTask: "Add task",
	allDay: "All day",
	loading: "Loading events",
	event: "event",
	events: (count) => (count === 1 ? "1 event" : `${count} events`),
	week: (weekNumber) => `W${weekNumber}`,
	resources: "Resources",
	goToDate: "Go to date",
	scheduleHint: "Click to add a schedule",
	scheduleHintDrag: "Click or drag to add a schedule",
	reorder: "Reorder",
	selectView: "Select view",
	zoomIn: "Zoom in",
	zoomOut: "Zoom out",
	resizePanel: "Resize panel",
	jumpToBar: (title) => `Scroll to "${title}"`,
	progress: (percent) => `${percent}% complete`,
	durationDays: (days) => (days === 1 ? "1 day" : `${days} days`),
	continues: "continues",
	planned: (rangeLabel) => `Planned ${rangeLabel}`,
	milestone: "milestone",
	scales: {
		day: "Day",
		week: "Week",
		month: "Month",
		quarter: "Quarter",
		year: "Year"
	}
};

const DEFAULT_FORMATS = {
	monthTitle: "MMMM yyyy",
	dayTitle: "EEEE, MMMM d, yyyy",
	timeGutter: "h a",
	eventTime: "h:mm a"
};

// Ends are exclusive, so the last shown instant is end - 1ms (subMilliseconds
// keeps a zoned date zoned).
const lastInstant = (start, end) => (end.getTime() - 1 >= start.getTime() ? subMilliseconds(end, 1) : start);

const formatTitleWith = (cfg) => (scale, ctx) => {
	const opts = { locale: ctx.locale };
	const date = ctx.date;

	if(scale === "day") {
		return format(date, cfg.formats.dayTitle, opts);
	}

	if(scale === "month") {
		return format(date, cfg.formats.monthTitle, opts);
	}

	if(scale === "quarter") {
		return format(date, "QQQ yyyy", opts);
	}

	if(scale === "year") {
		return format(date, "yyyy", opts);
	}

	const rangeEnd = subMilliseconds(ctx.activeRange.end, 1);
	const start = ctx.activeRange.start;

	if(isSameMonth(start, rangeEnd)) {
		return `${format(start, "MMMM d", opts)} - ${format(rangeEnd, "d, yyyy", opts)}`;
	}

	if(isSameYear(start, rangeEnd)) {
		return `${format(start, "MMM d", opts)} - ${format(rangeEnd, "MMM d, yyyy", opts)}`;
	}

	return `${format(start, "MMM d, yyyy", opts)} - ${format(rangeEnd, "MMM d, yyyy", opts)}`;
};

const formatEventTimeWith = (cfg) => (start, end, allDay, locale) => {
	const opts = { locale };

	if(end.getTime() === start.getTime()) {
		return allDay ? format(start, "MMM d, yyyy", opts) : format(start, `MMM d, ${cfg.formats.eventTime}`, opts);
	}

	const last = lastInstant(start, end);

	if(allDay) {
		if(format(start, "yyyy-MM-dd") === format(last, "yyyy-MM-dd")) {
			return format(start, "MMM d, yyyy", opts);
		}

		if(isSameYear(start, last)) {
			return `${format(start, "MMM d", opts)} - ${format(last, "MMM d, yyyy", opts)}`;
		}

		return `${format(start, "MMM d, yyyy", opts)} - ${format(last, "MMM d, yyyy", opts)}`;
	}

	const fmt = cfg.formats.eventTime;

	if(format(start, "yyyy-MM-dd") !== format(last, "yyyy-MM-dd")) {
		return `${format(start, `MMM d, ${fmt}`, opts)} - ${format(end, `MMM d, ${fmt}`, opts)}`;
	}

	return `${format(start, fmt, opts)} - ${format(end, fmt, opts)}`;
};

/**
 * Default formatting functions bound to a config's labels/formats, so a
 * `formats` override reaches the default renderers.
 *
 * @param {{labels: object, formats: object}} cfg
 * @returns {object} functions
 */
const makeDefaultGanttFunctions = (cfg) => ({
	formatTitle: formatTitleWith(cfg),
	formatEventTime: formatEventTimeWith(cfg),
	formatDayRange: (range, locale) => {
		const opts = { locale };

		return `${format(range.start, "MMM d", opts)} - ${format(subMilliseconds(range.end, 1), "MMM d", opts)}`;
	},
	formatEventAriaLabel: (parts) => [
		parts.title,
		parts.timeLabel,
		parts.milestoneLabel,
		parts.rowTitle,
		parts.progressLabel,
		parts.plannedLabel,
		parts.continues ? cfg.labels.continues : undefined
	].filter(Boolean).join(", ")
});

export const DEFAULT_GANTT_I18N = {
	labels: DEFAULT_LABELS,
	formats: DEFAULT_FORMATS,
	functions: makeDefaultGanttFunctions({ labels: DEFAULT_LABELS, formats: DEFAULT_FORMATS })
};

/**
 * Merge a partial override into the defaults key by key (`labels.scales` per
 * scale); default functions are re-bound to the merged labels/formats.
 *
 * @param {object} [overrides] `{ labels?, formats?, functions? }`
 * @returns {object} GanttI18nConfig
 */
export const mergeGanttI18n = (overrides) => {
	if(!overrides) {
		return DEFAULT_GANTT_I18N;
	}

	const overrideLabels = overrides.labels || {};
	const labels = Object.assign({}, DEFAULT_LABELS, overrideLabels, {
		scales: Object.assign({}, DEFAULT_LABELS.scales, overrideLabels.scales)
	});
	const formats = Object.assign({}, DEFAULT_FORMATS, overrides.formats);

	return {
		labels,
		formats,
		functions: Object.assign(makeDefaultGanttFunctions({ labels, formats }), overrides.functions)
	};
};
