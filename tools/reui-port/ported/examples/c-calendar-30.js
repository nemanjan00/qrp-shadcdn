// Ported from ReUI's c-calendar-30 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Field, FieldGroup, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, Popover, PopoverContent, PopoverTrigger, Separator, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar, Clock } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { format } from "date-fns";
export default function Pattern() {
	const id = uid("pick-date");
	const s = state({
		date: new Date(new Date().getFullYear(), new Date().getMonth(), 12)
	});
	return Popover(PopoverTrigger([Button({
		class: "group/pick-date w-60 justify-between",
		id: id,
		variant: "outline"
	}, el("span", {
		class: () => cn("truncate", s.date && "text-muted-foreground")
	}, () => (s.date ? format(s.date, "PPP") : "Pick a date and time")), lucideIcon("calendar", LucideCalendar, {
		"aria-hidden": "true",
		class: "text-muted-foreground/80 group-hover:text-foreground shrink-0 transition-colors"
	}))]), PopoverContent({
		align: "start",
		class: "w-auto"
	}, Calendar({
		mode: "single",
		selected: () => s.date,
		onSelect: (value) => {
			s.date = value;
		},
		class: "p-0"
	}), Separator(), FieldGroup({
		class: "grid grid-cols-2 gap-2.5"
	}, Field({
		class: "gap-1.5"
	}, FieldLabel({
		for: "time-from"
	}, "Start Time"), InputGroup(InputGroupInput({
		id: "time-from",
		type: "time",
		step: "1",
		value: "10:30:00",
		class: "appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	}), InputGroupAddon(lucideIcon("clock", Clock, {})))), Field({
		class: "gap-1.5"
	}, FieldLabel({
		for: "time-to"
	}, "End Time"), InputGroup(InputGroupInput({
		id: "time-to",
		type: "time",
		step: "1",
		value: "12:30:00",
		class: "appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	}), InputGroupAddon(lucideIcon("clock", Clock, {})))))));
}
