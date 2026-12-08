// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-29: calendar-29/calendar-29.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Input, Label, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { parseDate } from "chrono-node";
function formatDate(date) {
	if (!date) {
		return "";
	}
	return date.toLocaleDateString("en-US", {
		day: "2-digit",
		month: "long",
		year: "numeric"
	});
}
export default function Calendar29() {
	// React's useState initialisers read earlier ones; state() takes them at once.
	const initialValue = "In 2 days";
	const initialDate = parseDate(initialValue) || undefined;
	const s = state({
		open: false,
		value: initialValue,
		date: initialDate,
		month: initialDate
	});
	return el("div", {
		class: "flex flex-col gap-3"
	}, Label({
		for: "date",
		class: "px-1"
	}, "Schedule Date"), el("div", {
		class: "relative flex gap-2"
	}, Input({
		id: "date",
		value: () => s.value,
		placeholder: "Tomorrow or next week",
		class: "bg-background pr-10",
		onchange: e => {
			s.value = e.target.value;
			const date = parseDate(e.target.value);
			if (date) {
				s.date = date;
				s.month = date;
			}
		},
		onkeydown: e => {
			if (e.key === "ArrowDown") {
				e.preventDefault();
				s.open = true;
			}
		}
	}), Popover({
		open: () => s.open,
		onOpenChange: value => {
			s.open = value;
		}
	}, PopoverTrigger({
		asChild: true
	}, Button({
		id: "date-picker",
		variant: "ghost",
		class: "absolute top-1/2 right-2 size-6 -translate-y-1/2"
	}, lucideIcon("calendar", LucideCalendar, {
		class: "size-3.5"
	}), el("span", {
		class: "sr-only"
	}, "Select date"))), PopoverContent({
		class: "w-auto overflow-hidden p-0",
		align: "end"
	}, Calendar({
		mode: "single",
		selected: () => s.date,
		captionLayout: "dropdown",
		month: () => s.month,
		onMonthChange: value => {
			s.month = value;
		},
		onSelect: date => {
			s.date = date;
			s.value = formatDate(date);
			s.open = false;
		}
	})))), el("div", {
		class: "text-muted-foreground px-1 text-sm"
	}, "Your post will be published on", " ", el("span", {
		class: "font-medium"
	}, () => formatDate(s.date)), "."));
}
