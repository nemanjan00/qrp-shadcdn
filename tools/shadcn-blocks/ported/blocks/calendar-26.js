// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-26: calendar-26/calendar-26.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Input, Label, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Calendar26() {
	const s = state({
		openFrom: false,
		openTo: false,
		dateFrom: new Date("2025-06-01"),
		dateTo: new Date("2025-06-03")
	});
	return el("div", {
		class: "flex w-full max-w-64 min-w-0 flex-col gap-6"
	}, el("div", {
		class: "flex gap-4"
	}, el("div", {
		class: "flex flex-1 flex-col gap-3"
	}, Label({
		for: "date-from",
		class: "px-1"
	}, "Check-in"), Popover({
		open: () => s.openFrom,
		onOpenChange: value => {
			s.openFrom = value;
		}
	}, PopoverTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		id: "date-from",
		class: "w-full justify-between font-normal"
	}, () => s.dateFrom ? s.dateFrom.toLocaleDateString("en-US", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	}) : "Select date", lucideIcon("chevron-down", LucideChevronDown, {}))), PopoverContent({
		class: "w-auto overflow-hidden p-0",
		align: "start"
	}, Calendar({
		mode: "single",
		selected: () => s.dateFrom,
		// react-day-picker opens on today's month whatever is selected;
		// qrp-shadcdn's Calendar opens on the selection unless told.
		defaultMonth: new Date(),
		captionLayout: "dropdown",
		onSelect: date => {
			s.dateFrom = date;
			s.openFrom = false;
		}
	})))), el("div", {
		class: "flex flex-col gap-3"
	}, Label({
		for: "time-from",
		class: "invisible px-1"
	}, "From"), Input({
		type: "time",
		id: "time-from",
		step: "1",
		defaultValue: "10:30:00",
		class: "bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	}))), el("div", {
		class: "flex gap-4"
	}, el("div", {
		class: "flex flex-1 flex-col gap-3"
	}, Label({
		for: "date-to",
		class: "px-1"
	}, "Check-out"), Popover({
		open: () => s.openTo,
		onOpenChange: value => {
			s.openTo = value;
		}
	}, PopoverTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		id: "date-to",
		class: "w-full justify-between font-normal"
	}, () => s.dateTo ? s.dateTo.toLocaleDateString("en-US", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	}) : "Select date", lucideIcon("chevron-down", LucideChevronDown, {}))), PopoverContent({
		class: "w-auto overflow-hidden p-0",
		align: "start"
	}, Calendar({
		mode: "single",
		selected: () => s.dateTo,
		// react-day-picker opens on today's month whatever is selected;
		// qrp-shadcdn's Calendar opens on the selection unless told.
		defaultMonth: new Date(),
		captionLayout: "dropdown",
		onSelect: date => {
			s.dateTo = date;
			s.openTo = false;
		},
		// React's `dateFrom && { before: dateFrom }`, as a predicate that
		// follows the From date (a function matcher is called per day).
		disabled: day => Boolean(s.dateFrom) && day < new Date(s.dateFrom.getFullYear(), s.dateFrom.getMonth(), s.dateFrom.getDate())
	})))), el("div", {
		class: "flex flex-col gap-3"
	}, Label({
		for: "time-to",
		class: "invisible px-1"
	}, "To"), Input({
		type: "time",
		id: "time-to",
		step: "1",
		defaultValue: "12:30:00",
		class: "bg-background appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	}))));
}