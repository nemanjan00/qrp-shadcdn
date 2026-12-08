// Ported from ReUI's c-gantt-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { Gantt, GanttNav, GanttView } from "@nemanjan00/qrp-shadcdn/reui/gantt";
import { addDays, startOfDay, startOfWeek } from "date-fns";
/** Two-level white-label task tree; bars attach to leaf rows by id. */
const INITIAL_RESOURCES = [{
	id: "planning",
	title: "Planning",
	children: [{
		id: "brief",
		title: "Project brief"
	}, {
		id: "scope",
		title: "Scope review"
	}]
}, {
	id: "design",
	title: "Design",
	children: [{
		id: "wireframes",
		title: "Wireframes"
	}, {
		id: "visual-design",
		title: "Visual design"
	}]
}, {
	id: "build",
	title: "Build",
	children: [{
		id: "frontend",
		title: "Frontend"
	}, {
		id: "backend",
		title: "Backend"
	}, {
		id: "qa",
		title: "QA pass"
	}]
}];

/** Small white-label fixture built around the current week. */
function buildBars(anchor) {
	const week = startOfWeek(startOfDay(anchor), {
		weekStartsOn: 0
	});
	const day = dayOffset => addDays(week, dayOffset);
	const bar = (resourceId, title, startOffset, days, color, progress) => ({
		id: `bar-${resourceId}`,
		title,
		start: day(startOffset),
		end: day(startOffset + days),
		allDay: true,
		color,
		resourceId,
		progress
	});
	return [bar("brief", "Project brief", -9, 3, "var(--color-blue-500)", 100), bar("scope", "Scope review", -6, 2, "var(--color-sky-500)", 100), bar("wireframes", "Wireframes", -4, 4, "var(--color-violet-500)", 80), bar("visual-design", "Visual design", 0, 5, "var(--color-purple-500)", 35), bar("frontend", "Frontend", 3, 7, "var(--color-emerald-500)", 10), bar("backend", "Backend", 5, 6, "var(--color-teal-500)"), bar("qa", "QA pass", 12, 4, "var(--color-amber-500)")];
}
export default function Pattern() {
	const bars = buildBars(new Date());
	// Controlled tree so the rows can be dragged into a new order. Wiring
	// onResourceReorder is all it takes to reveal the drag grip on each row.
	const s = state({
		resources: INITIAL_RESOURCES
	});
	return el("div", {
		class: "w-full p-4"
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		class: "p-0"
	}, Gantt({
		defaultEvents: bars,
		resources: () => s.resources,
		defaultScale: "month",
		treePanel: {
			width: 240
		},
		onResourceReorder: proposal => s.resources = proposal.resources,
		class: "h-[480px] w-full"
	}, GanttNav(), GanttView()))));
}
