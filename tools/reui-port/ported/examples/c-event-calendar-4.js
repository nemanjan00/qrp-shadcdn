// Ported from ReUI's c-event-calendar-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { createEventCalendar, EventCalendar, EventCalendarContent, EventCalendarNav, EventCalendarToolbar } from "@nemanjan00/qrp-shadcdn/reui/event-calendar";
import { Code, Compass, Flag, Megaphone, Palette, Plus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addDays, startOfDay, startOfWeek } from "date-fns";
/** One source of truth per track: the bar color, its legend label, and the
 *  leading icon. IconPlaceholder props stay static string literals here (a rule
 *  the `shadcn add` transform relies on) - the map just picks which prebuilt
 *  element to render. A DOM node lives in one place, so `icon` builds a fresh one
 *  per chip. */
const CATEGORY = {
	design: {
		label: "Design",
		color: "var(--color-violet-500)",
		icon: () => lucideIcon("palette", Palette, {
			class: "size-3.5",
			"aria-hidden": "true"
		})
	},
	engineering: {
		label: "Engineering",
		color: "var(--color-sky-500)",
		icon: () => lucideIcon("code", Code, {
			class: "size-3.5",
			"aria-hidden": "true"
		})
	},
	marketing: {
		label: "Marketing",
		color: "var(--color-orange-500)",
		icon: () => lucideIcon("megaphone", Megaphone, {
			class: "size-3.5",
			"aria-hidden": "true"
		})
	},
	product: {
		label: "Product",
		color: "var(--color-teal-500)",
		icon: () => lucideIcon("compass", Compass, {
			class: "size-3.5",
			"aria-hidden": "true"
		})
	}
};
/** A month of cross-functional work: multi-day project bars you can drag to
 *  reschedule and resize by the edge to span more or fewer days. Anchored to
 *  the current week so the month opens full. */
function buildEvents(anchor) {
	const week = startOfWeek(startOfDay(anchor), {
		weekStartsOn: 1
	});
	const day = offset => addDays(week, offset);
	const span = (id, title, startOffset, endOffset, category) => ({
		id,
		title,
		// all-day, end-exclusive: [startOffset, endOffset) covers whole days
		start: day(startOffset),
		end: day(endOffset),
		allDay: true,
		color: CATEGORY[category].color,
		data: {
			category
		}
	});
	return [span("onboarding", "Onboarding revamp", -2, 1, "product"), span("design-sprint", "Design sprint", 1, 4, "design"), span("api-migration", "API migration", 2, 6, "engineering"), span("user-research", "User research", 3, 5, "product"), span("brand-refresh", "Brand refresh", 8, 10, "design"), span("launch", "Launch campaign", 9, 13, "marketing"), span("roadmap", "Roadmap review", 15, 16, "engineering")];
}

/** Fully custom chip via `renderEvent`: a compact single-row bar with an inline
 *  category icon (no container) and the title. The icon and title share one
 *  `flex items-center` row so the bar stays slim at any span. */
function renderChip({
	occurrence
}) {
	const category = occurrence.event.data?.category;
	if (!category) return undefined;
	return el("span", {
		class: "flex w-full min-w-0 items-center gap-1.5"
	}, el("span", {
		class: "flex shrink-0 text-(--ec-event-color)"
	}, CATEGORY[category].icon()), el("span", {
		class: "truncate font-medium"
	}, occurrence.event.title));
}

/** Hover tooltip: the title and its track. */
function renderTooltip({
	occurrence
}) {
	const category = occurrence.event.data?.category;
	if (!category) return undefined;
	return el("div", {
		class: "space-y-0.5"
	}, el("p", {
		class: "font-medium"
	}, occurrence.event.title), el("p", {
		class: "text-muted-foreground text-xs"
	}, CATEGORY[category].label));
}
export default function Pattern() {
	const events = buildEvents(new Date());
	const ids = { next: 0 };
	// The calendar instance up front: its `api` drives the toolbar buttons.
	const calendar = createEventCalendar({
		defaultEvents: events,
		defaultView: "month",
		weekStartsOn: 1,
		interactions: {
			drag: true,
			resize: true,
			selectSlot: false
		}
	});
	const { api } = calendar;

	// Add a multi-day design project starting today and jump to it - a minimal
	// stand-in for a real "new project" flow.
	const addProject = () => {
		const start = startOfDay(new Date());
		api.addEvent({
			id: `project-${ids.next++}`,
			title: "New project",
			start,
			end: addDays(start, 3),
			allDay: true,
			color: CATEGORY.design.color,
			data: {
				category: "design"
			}
		});
		api.goTo(start);
	};

	// Add a single-day product milestone today.
	const addMilestone = () => {
		const start = startOfDay(new Date());
		api.addEvent({
			id: `milestone-${ids.next++}`,
			title: "Milestone",
			start,
			end: addDays(start, 1),
			allDay: true,
			color: CATEGORY.product.color,
			data: {
				category: "product"
			}
		});
		api.goTo(start);
	};
	return el("div", {
		class: "w-full p-4"
	}, Card({
		class: "w-full py-0"
	}, CardContent({
		// flex flex-col gap-3: ReUI's (radix-vega) CardContent stacks its children
		// with that gap; qrp-shadcdn's new-york one does not.
		class: "p-0 flex flex-col gap-3"
	}, EventCalendar({
		calendar,
		renderEvent: renderChip,
		renderEventTooltip: renderTooltip,
		eventTooltip: {
			side: "top"
		},
		class: "h-[640px] w-full"
	}, el("div", {
		class: "flex flex-wrap items-center gap-2 pe-2"
	}, EventCalendarNav({
		class: "min-w-0 flex-1",
		showViewSwitcher: false
	}), EventCalendarToolbar(Button({
		variant: "outline",
		size: "sm",
		onclick: addMilestone
	}, lucideIcon("flag", Flag, {
		class: "size-4",
		"aria-hidden": "true"
	}), "Milestone"), Button({
		size: "sm",
		onclick: addProject
	}, lucideIcon("plus", Plus, {
		class: "size-4",
		"aria-hidden": "true"
	}), "New project"))), EventCalendarContent()), el("div", {
		class: "text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 text-xs"
	}, Object.keys(CATEGORY).map(key => el("span", {
		class: "flex items-center gap-1.5"
	}, el("span", {
		"aria-hidden": "true",
		class: "size-2 rounded-full",
		style: {
			backgroundColor: CATEGORY[key].color
		}
	}), CATEGORY[key].label))))));
}
