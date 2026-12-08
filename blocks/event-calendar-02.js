/**
 * @block event-calendar-02
 * @title Agenda list with mini calendar
 * @description A compact agenda: a month calendar marks days with events, and the list beside it shows the selected day's events with times and locations.
 * @categories event-calendar, calendar, list
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Badge, Calendar, Card, CardContent, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { MapPin } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ MapPin });
const dayKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
const offset = (days) => {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
};
const EVENTS = [
	{ id: 1, day: offset(0), time: "09:30", title: "Stand-up", place: "Room 2", tag: "Team" },
	{ id: 2, day: offset(0), time: "13:00", title: "Lunch with Ana", place: "Café Lume", tag: "Personal" },
	{ id: 3, day: offset(2), time: "15:00", title: "Quarterly review", place: "Board room", tag: "Team" },
	{ id: 4, day: offset(5), time: "18:30", title: "Climbing", place: "Wall Street Gym", tag: "Personal" }
];

export default function EventCalendar02() {
	const s = state({ date: offset(0) });
	const dayEvents = () => (s.date ? EVENTS.filter((entry) => dayKey(entry.day) === dayKey(s.date)) : []);
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "w-full max-w-3xl" }, CardContent({ class: "grid gap-6 md:grid-cols-[auto_1fr]" },
			el("div", { class: "flex justify-center" }, Calendar({
				mode: "single",
				selected: [s, "date"],
				modifiers: { busy: EVENTS.map((entry) => entry.day) },
				modifiersClassNames: { busy: "font-bold underline underline-offset-4" },
				class: "rounded-md border"
			})),
			el("div", { class: "flex flex-col gap-3" },
				CardHeader({ class: "px-0" }, CardTitle(() => (s.date ? s.date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }) : "Pick a day"))),
				when(() => dayEvents().length > 0,
					() => el("ul", { class: "flex flex-col gap-2" }, list(dayEvents, (entry) => entry.id, (entry) => el("li", { class: "flex items-start gap-3 rounded-lg border p-3" },
						el("span", { class: "w-12 shrink-0 text-sm font-medium tabular-nums" }, entry.time),
						el("div", { class: "flex min-w-0 flex-1 flex-col gap-1" },
							el("span", { class: "font-medium" }, entry.title),
							el("span", { class: "flex items-center gap-1 text-xs text-muted-foreground" }, I.MapPin({ class: "size-3" }), entry.place)),
						Badge({ variant: "outline" }, entry.tag)))),
					() => el("p", { class: "text-sm text-muted-foreground" }, "Nothing planned."))))));
}
