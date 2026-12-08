// Ported from ReUI's c-calendar-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, CardFooter, cn } from "@nemanjan00/qrp-shadcdn";
import { Plus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

/** "10am" / "11:30am": little-date's time style. */
const shortTime = (date) => {
	const hours = date.getHours() % 12 || 12;
	const minutes = date.getMinutes();

	return `${hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}${date.getHours() < 12 ? "am" : "pm"}`;
};

/**
 * little-date's `formatDateRange` for what this example shows, a range within
 * one day of the current year: "Jan 24, 10am - 11:30am".
 */
const formatDateRange = (from, to) => `${from.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${shortTime(from)} - ${shortTime(to)}`;
const events = [{
	title: "Product Launch",
	start: "2026-01-24T10:00:00",
	end: "2026-01-24T11:30:00",
	colorful: "after:bg-green-500"
}, {
	title: "Weekly Standup",
	start: "2026-01-28T13:00:00",
	end: "2026-01-28T13:30:00",
	colorful: "after:bg-yellow-500"
}, {
	title: "Code Review Session",
	start: "2026-01-31T15:00:00",
	end: "2026-01-31T16:00:00",
	colorful: "after:bg-blue-500"
}];
export default function Pattern() {
	const s = state({
		date: new Date()
	});
	return Card({
		class: "w-2xs py-4"
	}, CardContent({
		class: "px-4"
	}, Calendar({
		mode: "single",
		selected: () => s.date,
		onSelect: (value) => {
			s.date = value;
		},
		class: "w-full bg-transparent p-0",
		required: true
	})), CardFooter({
		class: "flex flex-col items-start gap-3 border-t px-4! pt-3! pb-0!"
	}, el("div", {
		class: "flex w-full items-center justify-between px-1"
	}, el("div", {
		class: "text-sm font-medium"
	}, () => s.date?.toLocaleDateString("en-US", {
		day: "numeric",
		month: "long",
		year: "numeric"
	})), Button({
		variant: "ghost",
		size: "icon",
		class: "size-6",
		title: "Add Event"
	}, lucideIcon("plus", Plus, {}), el("span", {
		class: "sr-only"
	}, "Add Event"))), el("div", {
		class: "flex w-full flex-col gap-2"
	}, events.map((event) => el("div", {
		class: cn("bg-muted relative p-2 pl-6 text-sm after:absolute after:inset-y-2 after:left-2 after:w-1", "rounded-md", "after:rounded-full", event.colorful)
	}, el("div", {
		class: "font-medium"
	}, event.title), el("div", {
		class: "text-muted-foreground text-xs"
	}, formatDateRange(new Date(event.start), new Date(event.end))))))));
}
