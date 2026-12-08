// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-30: calendar-30/calendar-30.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Label, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { formatDateRange } from "little-date";
export default function Calendar30() {
	const s = state({
		range: {
			from: new Date(2025, 5, 4),
			to: new Date(2025, 5, 10)
		}
	});
	return el("div", {
		class: "flex flex-col gap-3"
	}, Label({
		for: "dates",
		class: "px-1"
	}, "Select your stay"), Popover(PopoverTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		id: "dates",
		class: "w-56 justify-between font-normal"
	}, () => s.range?.from && s.range?.to ? formatDateRange(s.range.from, s.range.to, {
		includeTime: false
	}) : "Select date", lucideIcon("chevron-down", LucideChevronDown, {}))), PopoverContent({
		class: "w-auto overflow-hidden p-0",
		align: "start"
	}, Calendar({
		mode: "range",
		// react-day-picker opens on today's month whatever is selected;
		// qrp-shadcdn's Calendar opens on the selection unless told.
		defaultMonth: new Date(),
		selected: () => s.range,
		captionLayout: "dropdown",
		onSelect: range => {
			s.range = range;
		}
	}))));
}
