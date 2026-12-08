// Ported from ReUI's c-gantt-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { Gantt, GanttNav, GanttView, ganttLib } from "@nemanjan00/qrp-shadcdn/reui/gantt";
import { addDays, format, startOfWeek } from "date-fns";
const { resolveOffDay, toZoned, zonedStartOfDay } = ganttLib;
/**
 * The team's calendar zone. The gantt lays out and shades its days in it and
 * the adjust below counts working days in it, so the two always agree.
 */
const TIME_ZONE = "America/New_York";
const RESOURCES = [{
	id: "scope",
	title: "Scope review"
}, {
	id: "api",
	title: "API endpoints"
}, {
	id: "screens",
	title: "Client screens"
}, {
	id: "qa",
	title: "QA pass"
}, {
	id: "notes",
	title: "Release notes"
}];

/** Zoned midnight `days` away; DST-safe, where adding 24h is not. */
function shiftDays(day, days) {
	return zonedStartOfDay(addDays(toZoned(day, TIME_ZONE), days), TIME_ZONE);
}

/** Sunday of the current week, so the plan always sits around today. */
function currentWeek(anchor) {
	return startOfWeek(zonedStartOfDay(anchor, TIME_ZONE), {
		weekStartsOn: 0
	});
}
function buildBars(anchor) {
	const week = currentWeek(anchor);
	const bar = (resourceId, title, startOffset, days, color) => ({
		id: `bar-${resourceId}`,
		title,
		start: shiftDays(week, startOffset),
		end: shiftDays(week, startOffset + days),
		allDay: true,
		color,
		resourceId
	});
	return [bar("scope", "Scope review", 1, 2, "var(--color-blue-500)"),
		// 4 working days across the Friday holiday and the weekend: Wed to Tue
		bar("api", "API endpoints", 3, 7, "var(--color-violet-500)"), bar("screens", "Client screens", 10, 2, "var(--color-sky-500)"), bar("qa", "QA pass", 12, 4, "var(--color-emerald-500)"), bar("notes", "Release notes", 16, 1, "var(--color-amber-500)")];
}

/** Weekends plus a holiday on this week's Friday, in the same zone. */
function buildOffDays(anchor) {
	return {
		weekendDays: [0, 6],
		dates: [shiftDays(currentWeek(anchor), 5)]
	};
}

/** Working days in [start, end), read from the config the gantt shades. */
function countWorkdays(start, end, offDays) {
	let count = 0;
	for (let day = start; day < end; day = shiftDays(day, 1)) {
		if (!resolveOffDay(day, TIME_ZONE, offDays)) count++;
	}
	return count;
}

/** Exclusive end after `count` working days from a working-day start. */
function addWorkdays(start, count, offDays) {
	let day = start;
	for (let left = count; left > 0; day = shiftDays(day, 1)) {
		if (!resolveOffDay(day, TIME_ZONE, offDays)) left--;
	}
	return day;
}
const formatDay = day => format(toZoned(day, TIME_ZONE), "EEE, MMM d");
export default function Pattern() {
	const {
		bars,
		offDays,
		focus
	} = (() => {
		const now = new Date();
		return {
			bars: buildBars(now),
			offDays: buildOffDays(now),
			// open on the holiday weekend, whatever weekday today is
			focus: shiftDays(currentWeek(now), 6)
		};
	})();
	const s = state({
		status: "Drop a bar on a weekend or the holiday: it starts on the next working day."
	});

	// The gantt moves a bar by calendar days; this runs once on release and
	// returns the dates to commit instead. `event` is the bar before the move.
	const keepWorkingDays = ({
		event,
		start,
		source
	}) => {
		// a milestone (zero length) stays a point
		if (source !== "drag" || event.start.getTime() === event.end.getTime()) {
			return;
		}
		let first = start;
		while (resolveOffDay(first, TIME_ZONE, offDays)) first = shiftDays(first, 1);
		const days = Math.max(countWorkdays(event.start, event.end, offDays), 1);
		const end = addWorkdays(first, days, offDays);
		s.status = `${event.title}: ${formatDay(first)} to ${formatDay(shiftDays(end, -1))}, ${days} working ${days === 1 ? "day" : "days"}`;
		return {
			start: first,
			end
		};
	};
	return el("div", {
		class: "w-full p-4"
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		class: "p-0"
	}, Gantt({
		defaultEvents: bars,
		resources: RESOURCES,
		defaultScale: "month",
		initialCenter: focus,
		timeZone: TIME_ZONE,
		offDays: offDays,
		onEventUpdate: keepWorkingDays,
		defaultInteractions: {
			resize: false
		},
		treePanel: {
			width: 200
		},
		class: "h-[360px] w-full"
	}, GanttNav(), GanttView(), el("p", {
		role: "status",
		class: "text-muted-foreground border-t px-3 py-2"
	}, () => s.status)))));
}
