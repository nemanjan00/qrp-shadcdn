// Ported from ReUI's c-gantt-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Gantt, GanttNav, GanttToolbar, GanttView } from "@nemanjan00/qrp-shadcdn/reui/gantt";
import { Plus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addDays, startOfDay, startOfWeek } from "date-fns";
/** Owner headshots keyed by name. Missing entries (e.g. "Unassigned") fall
 *  back to initials, and the initials also show while the photo loads. */
const OWNER_AVATARS = {
	"Ada Lovelace": "https://randomuser.me/api/portraits/women/44.jpg",
	"Grace Hopper": "https://randomuser.me/api/portraits/women/68.jpg",
	"Alan Turing": "https://randomuser.me/api/portraits/men/32.jpg",
	"Linus Torvalds": "https://randomuser.me/api/portraits/men/54.jpg",
	"Katherine Johnson": "https://randomuser.me/api/portraits/women/90.jpg",
	"Margaret Hamilton": "https://randomuser.me/api/portraits/women/12.jpg"
};

/** First + last initial from an owner name, used as the avatar fallback -
 *  "Ada Lovelace" reads "AL", "Unassigned" reads "UN". */
function ownerInitials(name) {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "?";
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Status label -> ReUI badge light variant (green done, amber in progress,
 *  neutral not started). */
const STATUS_VARIANT = {
	Done: "success-light",
	"In progress": "warning-light",
	"Not started": "secondary"
};

/**
 * Status report: the left tree panel doubles as a task table with Owner and
 * Status columns beside each phase, every bar carries a progress fill, and the
 * timeline is drag-locked. New tasks are appended as rows from the toolbar.
 */
const INITIAL_RESOURCES = [{
	id: "planning",
	title: "Planning",
	children: [{
		id: "requirements",
		title: "Requirements"
	}, {
		id: "design-phase",
		title: "Design"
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
	}]
}, {
	id: "launch",
	title: "Launch",
	children: [{
		id: "qa",
		title: "QA & Testing"
	}, {
		id: "rollout",
		title: "Rollout"
	}]
}];

/** Owner + status per task, keyed by resource.id - GanttResource has no room
 *  for custom fields, so the extra column data lives in a lookup of your own. */
const INITIAL_META = {
	requirements: {
		owner: "Ada Lovelace",
		status: "Done"
	},
	"design-phase": {
		owner: "Grace Hopper",
		status: "Done"
	},
	frontend: {
		owner: "Alan Turing",
		status: "In progress"
	},
	backend: {
		owner: "Linus Torvalds",
		status: "In progress"
	},
	qa: {
		owner: "Katherine Johnson",
		status: "Not started"
	},
	rollout: {
		owner: "Margaret Hamilton",
		status: "Not started"
	}
};

/** Status-report fixture - progress descends from finished planning to
 *  not-started launch, and the phases straddle today so the now-line falls
 *  mid-plan. Kept inside a month so every phase reads at a glance. */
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
	return [bar("requirements", "Requirements", -10, 8, "var(--color-blue-500)", 100), bar("design-phase", "Design", -8, 8, "var(--color-sky-500)", 100), bar("frontend", "Frontend", -2, 10, "var(--color-violet-500)", 60), bar("backend", "Backend", 0, 10, "var(--color-purple-500)", 45), bar("qa", "QA & Testing", 8, 8, "var(--color-amber-500)", 0), bar("rollout", "Rollout", 14, 5, "var(--color-emerald-500)", 0)];
}
export default function Pattern() {
	const bars = buildBars(new Date());
	const gantt = { api: null };
	const s = state({
		resources: INITIAL_RESOURCES,
		meta: INITIAL_META
	});
	// A ref (not state) numbers each appended task, so ids stay unique even when
	// the button is clicked several times before a re-render.
	const added = { count: 0 };

	// Extra tree-panel columns after the pinned name column. Built from meta so
	// appended rows pick up their Owner and Status; group rows return null.
	// A thunk reading s.meta rebuilds the columns when meta changes (React's
	// useMemo on [meta]).
	const columns = () => columnsFor(s.meta);
	const columnsFor = (meta) => [{
		id: "owner",
		title: "Owner",
		width: 130,
		align: "start",
		render: ({
			resource,
			isGroup
		}) => {
			if (isGroup) return null;
			const owner = meta[resource.id]?.owner;
			if (!owner) return null;
			return el("span", {
				class: "flex min-w-0 items-center gap-2"
			}, Avatar({
				class: "size-5 shrink-0"
			}, AvatarImage({
				src: OWNER_AVATARS[owner],
				alt: owner
			}), AvatarFallback({
				class: "text-[10px]"
			}, ownerInitials(owner))), el("span", {
				class: "truncate"
			}, owner));
		}
	}, {
		id: "status",
		title: "Status",
		width: 100,
		align: "start",
		render: ({
			resource,
			isGroup
		}) => {
			if (isGroup) return null;
			const status = meta[resource.id]?.status;
			return status ? Badge({
				variant: STATUS_VARIANT[status] ?? "secondary",
				size: "sm"
			}, status) : null;
		}
	}];

	// Append a new task as its own row under the Launch phase, register its
	// Owner/Status, and drop a not-started bar on its row.
	const addTask = () => {
		const api = gantt.api;
		if (!api) return;
		const n = ++added.count;
		const id = `task-${n}`;
		s.resources = (prev => prev.map(group => group.id === "launch" ? {
			...group,
			children: [...(group.children ?? []), {
				id,
				title: `New task ${n}`
			}]
		} : group))(s.resources);
		s.meta = (prev => ({
			...prev,
			[id]: {
				owner: "Unassigned",
				status: "Not started"
			}
		}))(s.meta);
		const week = startOfWeek(startOfDay(new Date()), {
			weekStartsOn: 0
		});
		const start = addDays(week, n % 6 - 2);
		api.addEvent({
			id: `bar-${id}`,
			title: `New task ${n}`,
			start,
			end: addDays(start, 5),
			allDay: true,
			color: "var(--color-slate-400)",
			resourceId: id,
			progress: 0
		});
	};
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
		setApi: (api) => {
			gantt.api = api;
		},
		defaultInteractions: {
			drag: false,
			resize: false,
			selectSlot: false
		},
		columns: columns,
		treePanel: {
			width: 400,
			nameColumnWidth: 150
		},
		class: "h-[500px] w-full"
	}, el("div", {
		class: "flex flex-wrap items-center gap-2 border-b pe-3"
	}, GanttNav({
		class: "min-w-0 flex-1 border-b-0"
	}), GanttToolbar(Button({
		variant: "outline",
		size: "sm",
		onclick: addTask
	}, lucideIcon("plus", Plus, {
		class: "size-4",
		"aria-hidden": "true"
	}), "Add task"))), GanttView()))));
}
