// Ported from ReUI's c-calendar-28 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, Popover, PopoverContent, PopoverTrigger, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { format, subDays, subMonths, subYears } from "date-fns";
export default function Pattern() {
	const id = uid("pick-date");
	const today = new Date();
	const yesterday = subDays(today, 1);
	const lastWeek = subDays(today, 7);
	const lastMonth = subMonths(today, 1);
	const lastYear = subYears(today, 1);
	const s = state({
		month: today,
		date: today
	});
	return Popover(PopoverTrigger([Button({
		class: "group/pick-date w-60 justify-between",
		id: id,
		variant: "outline"
	}, el("span", {
		class: () => cn("truncate", s.date && "text-muted-foreground")
	}, () => (s.date ? format(s.date, "LLL dd, y") : "Pick a date")), lucideIcon("calendar", LucideCalendar, {
		"aria-hidden": "true",
		class: "text-muted-foreground/80 group-hover:text-foreground shrink-0 transition-colors"
	}))]), PopoverContent({
		align: "start",
		class: "w-auto p-0"
	}, Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, el("div", {
		class: "flex max-sm:flex-col"
	}, el("div", {
		class: "relative py-4 max-sm:order-1 max-sm:border-t sm:w-32"
	}, el("div", {
		class: "h-full sm:border-e"
	}, el("div", {
		class: "flex flex-col px-2"
	}, Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = today;
			s.month = today;
		},
		size: "sm",
		variant: "ghost"
	}, "Today"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = yesterday;
			s.month = yesterday;
		},
		size: "sm",
		variant: "ghost"
	}, "Yesterday"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = lastWeek;
			s.month = lastWeek;
		},
		size: "sm",
		variant: "ghost"
	}, "Last week"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = lastMonth;
			s.month = lastMonth;
		},
		size: "sm",
		variant: "ghost"
	}, "Last month"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = lastYear;
			s.month = lastYear;
		},
		size: "sm",
		variant: "ghost"
	}, "Last year")))), Calendar({
		disabled: [{
			after: today
		}],
		mode: "single",
		month: () => s.month,
		onMonthChange: (value) => {
			s.month = value;
		},
		onSelect: (newDate) => {
			if(newDate) {
				s.date = newDate;
			}
		},
		selected: () => s.date
	}))))));
}
