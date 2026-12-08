/**
 * @block gantt-01
 * @title Launch plan Gantt
 * @description ReUI's Gantt with a phase/task tree, bars with progress around the current week and a scale switcher, inside a card.
 * @categories gantt, project-management, timeline
 */
import { el } from "@nemanjan00/qrp";
import { Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { Gantt, GanttNav, GanttView } from "@nemanjan00/qrp-shadcdn/reui/gantt";

const DAY_MS = 86400000;
const RESOURCES = [
	{ id: "discover", title: "Discovery", children: [{ id: "interviews", title: "Customer interviews" }, { id: "brief", title: "Launch brief" }] },
	{ id: "make", title: "Make", children: [{ id: "site", title: "Landing page" }, { id: "docs", title: "Docs refresh" }, { id: "video", title: "Demo video" }] },
	{ id: "ship", title: "Ship", children: [{ id: "beta", title: "Private beta" }, { id: "launch", title: "Public launch" }] }
];

const weekStart = () => {
	const now = new Date();
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	return new Date(today.getTime() - today.getDay() * DAY_MS);
};
const bars = () => {
	const start = weekStart();
	const bar = (resourceId, title, from, days, color, progress) => ({
		id: `bar-${resourceId}`, title, resourceId, color, progress, allDay: true,
		start: new Date(start.getTime() + from * DAY_MS),
		end: new Date(start.getTime() + (from + days) * DAY_MS)
	});
	return [
		bar("interviews", "Interviews", -10, 5, "var(--color-sky-500)", 100),
		bar("brief", "Brief", -5, 3, "var(--color-blue-500)", 100),
		bar("site", "Landing page", -2, 6, "var(--color-violet-500)", 60),
		bar("docs", "Docs", 1, 5, "var(--color-purple-500)", 20),
		bar("video", "Video", 3, 4, "var(--color-fuchsia-500)", 0),
		bar("beta", "Beta", 7, 5, "var(--color-emerald-500)", 0),
		bar("launch", "Launch", 13, 1, "var(--color-amber-500)", 0)
	];
};

export default function Gantt01() {
	return el("div", { class: "w-full p-4" },
		Card({ class: "w-full py-0" }, CardContent({ class: "p-0" },
			Gantt({ defaultEvents: bars(), resources: RESOURCES, defaultScale: "month", treePanel: { width: 220 }, class: "h-[480px] w-full" },
				GanttNav(), GanttView()))));
}
