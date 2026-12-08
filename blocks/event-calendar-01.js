/**
 * @block event-calendar-01
 * @title Team calendar
 * @description ReUI's EventCalendar in a card with month/week/day views, team events this week and an add-event button that drops a new meeting on today.
 * @categories event-calendar, calendar, productivity
 */
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { createEventCalendar, EventCalendar, EventCalendarContent, EventCalendarNav, EventCalendarToolbar } from "@nemanjan00/qrp-shadcdn/reui/event-calendar";
import { Plus } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Plus });
const HOUR_MS = 3600000;

const at = (dayOffset, hour, minutes = 0) => {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, hour, minutes);
};
const event = (id, title, day, hour, hours, color) => ({ id, title, start: at(day, hour), end: new Date(at(day, hour).getTime() + hours * HOUR_MS), color });

export default function EventCalendar01() {
	const calendar = createEventCalendar({
		defaultView: "week",
		defaultEvents: [
			event("e1", "Planning", 0, 10, 1, "var(--color-blue-500)"),
			event("e2", "Design review", 1, 14, 1.5, "var(--color-violet-500)"),
			event("e3", "Customer call", 2, 11, 0.5, "var(--color-emerald-500)"),
			event("e4", "Retro", 3, 16, 1, "var(--color-amber-500)")
		],
		dayStartHour: 8,
		dayEndHour: 19
	});
	const counter = { next: 0 };
	const add = () => {
		counter.next += 1;
		calendar.api.addEvent({ id: `new-${counter.next}`, title: "New meeting", start: at(0, 13), end: at(0, 14), color: "var(--color-rose-500)" });
		calendar.api.goTo(at(0, 13));
	};
	return el("div", { class: "w-full p-4" },
		Card({ class: "w-full py-0" }, CardContent({ class: "flex flex-col gap-3 p-0" },
			EventCalendar({ calendar, class: "h-[600px] w-full" },
				el("div", { class: "flex flex-wrap items-center gap-2 pe-2" },
					EventCalendarNav({ class: "min-w-0 flex-1" }),
					EventCalendarToolbar(Button({ size: "sm", onclick: add }, I.Plus(), "Add event"))),
				EventCalendarContent()))));
}
