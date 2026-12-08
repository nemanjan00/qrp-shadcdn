// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-28: calendar-28/calendar-28.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Input, Label, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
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
function isValidDate(date) {
	if (!date) {
		return false;
	}
	return !isNaN(date.getTime());
}
export default function Calendar28() {
	// React's useState initialisers read earlier ones; state() takes them at once.
	const initialDate = new Date("2025-06-01");
	const s = state({
		open: false,
		date: initialDate,
		month: initialDate,
		value: formatDate(initialDate)
	});
	return el("div", {
		class: "flex flex-col gap-3"
	}, Label({
		for: "date",
		class: "px-1"
	}, "Subscription Date"), el("div", {
		class: "relative flex gap-2"
	}, Input({
		id: "date",
		value: () => s.value,
		placeholder: "June 01, 2025",
		class: "bg-background pr-10",
		onchange: e => {
			const date = new Date(e.target.value);
			s.value = e.target.value;
			if (isValidDate(date)) {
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
		size: "icon",
		class: "absolute right-2 top-1/2 h-6 w-6 -translate-y-1/2"
	}, lucideIcon("calendar", LucideCalendar, {
		class: "size-3"
	}), el("span", {
		class: "sr-only"
	}, "Select date"))), PopoverContent({
		class: "w-auto overflow-hidden p-0",
		align: "end",
		alignOffset: -8,
		sideOffset: 10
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
	})))));
}
