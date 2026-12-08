// Ported from ReUI's c-calendar-27 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, Popover, PopoverContent, PopoverTrigger, ScrollArea, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { format } from "date-fns";
export default function Pattern() {
	const id = uid("pick-date");
	const today = new Date();
	const s = state({
		date: today,
		time: null
	});
	// Button's variant may be a thunk: the classes and data-variant follow it.
	const slotButton = (timeSlot, available) => Button({
		class: "w-full",
		disabled: !available,
		onclick: () => {
			s.time = timeSlot;
		},
		size: "sm",
		variant: () => (s.time === timeSlot ? "default" : "outline")
	}, timeSlot);

	// Mock time slots data
	const timeSlots = [{
		available: false,
		time: "09:00"
	}, {
		available: false,
		time: "09:30"
	}, {
		available: true,
		time: "10:00"
	}, {
		available: true,
		time: "10:30"
	}, {
		available: true,
		time: "11:00"
	}, {
		available: true,
		time: "11:30"
	}, {
		available: false,
		time: "12:00"
	}, {
		available: true,
		time: "12:30"
	}, {
		available: true,
		time: "13:00"
	}, {
		available: true,
		time: "13:30"
	}, {
		available: true,
		time: "14:00"
	}, {
		available: false,
		time: "14:30"
	}, {
		available: false,
		time: "15:00"
	}, {
		available: true,
		time: "15:30"
	}, {
		available: true,
		time: "16:00"
	}, {
		available: true,
		time: "16:30"
	}, {
		available: true,
		time: "17:00"
	}, {
		available: true,
		time: "17:30"
	}];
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
	}, Calendar({
		disabled: [{
			before: today
		}],
		mode: "single",
		onSelect: (newDate) => {
			if(newDate) {
				s.date = newDate;
				s.time = null;
			}
		},
		selected: () => s.date
	}), el("div", {
		class: "relative w-full max-sm:h-48 sm:w-40"
	}, el("div", {
		class: "absolute inset-0 py-4 max-sm:border-t"
	}, ScrollArea({
		class: "h-full sm:border-s"
	}, el("div", {
		class: "space-y-3"
	}, el("div", {
		class: "flex h-5 shrink-0 items-center px-5"
	}, el("p", {
		class: "text-sm font-medium"
	}, () => format(s.date, "EEEE, d"))), el("div", {
		class: "grid gap-1.5 px-5 max-sm:grid-cols-2"
	}, timeSlots.map(({
		time: timeSlot,
		available
	}) => slotButton(timeSlot, available))))))))))));
}
