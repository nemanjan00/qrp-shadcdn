// Ported from ReUI's c-calendar-25 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, Popover, PopoverContent, PopoverTrigger, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { format } from "date-fns";
export default function Pattern() {
	const id = uid("pick-date");
	const s = state({
		date: undefined
	});
	return Popover(PopoverTrigger([Button({
		class: "group/pick-date w-60 justify-between",
		id: id,
		variant: "outline"
	}, el("span", {
		class: () => cn("truncate", !s.date && "text-muted-foreground")
	}, () => s.date?.from ? s.date.to ? [format(s.date.from, "LLL dd, y"), " -", " ", format(s.date.to, "LLL dd, y")] : format(s.date.from, "LLL dd, y") : "Pick a date range"), lucideIcon("calendar", LucideCalendar, {
		"aria-hidden": "true",
		class: "text-muted-foreground/80 group-hover:text-foreground shrink-0 transition-colors"
	}))]), PopoverContent({
		align: "start",
		class: "w-auto p-0"
	}, Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		mode: "range",
		selected: () => s.date,
		onSelect: (value) => {
			s.date = value;
		},
		numberOfMonths: 2
	})))));
}
