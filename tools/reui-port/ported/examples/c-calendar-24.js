// Ported from ReUI's c-calendar-24 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Popover, PopoverContent, PopoverTrigger, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { format } from "date-fns";

export default function Pattern() {
	const id = uid("pick-date");
	const s = state({
		date: undefined
	});

	// A one-item array: Radix's PopoverTrigger (no asChild) wraps the Button
	// in its own <button>, where a lone child would be adopted as the trigger.
	return Popover(PopoverTrigger([Button({
		class: "group/pick-date w-60 justify-between",
		id: id,
		variant: "outline"
	}, el("span", {
		class: () => cn("truncate", !s.date && "text-muted-foreground")
	}, () => (s.date ? format(s.date, "PPP") : "Pick a date")), lucideIcon("calendar", LucideCalendar, {
		"aria-hidden": "true",
		class: "opacity-60 transition-opacity group-hover/pick-date:opacity-100"
	}))]), PopoverContent({
		align: "start",
		class: "w-auto p-0"
	}, Calendar({
		mode: "single",
		onSelect: (value) => {
			s.date = value;
		},
		selected: () => s.date
	})));
}
