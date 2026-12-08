// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-16: calendar-16/calendar-16.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent, CardFooter, Input, Label } from "@nemanjan00/qrp-shadcdn";
import { Clock2 as LucideClock2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Calendar16() {
	const s = state({
		date: new Date(2025, 5, 12)
	});
	return Card({
		class: "w-fit py-4"
	}, CardContent({
		class: "px-4"
	}, Calendar({
		mode: "single",
		// react-day-picker opens on today's month whatever is selected;
		// qrp-shadcdn's Calendar opens on the selection unless told.
		defaultMonth: new Date(),
		selected: () => s.date,
		onSelect: value => {
			s.date = value;
		},
		class: "bg-transparent p-0"
	})), CardFooter({
		class: "flex flex-col gap-6 border-t px-4 pb-0 pt-4"
	}, el("div", {
		class: "flex w-full flex-col gap-3"
	}, Label({
		for: "time-from"
	}, "Start Time"), el("div", {
		class: "relative flex w-full items-center gap-2"
	}, lucideIcon("clock-2", LucideClock2, {
		class: "text-muted-foreground pointer-events-none absolute left-2.5 size-4 select-none"
	}), Input({
		id: "time-from",
		type: "time",
		step: "1",
		defaultValue: "10:30:00",
		class: "appearance-none pl-8 [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	}))), el("div", {
		class: "flex w-full flex-col gap-3"
	}, Label({
		for: "time-to"
	}, "End Time"), el("div", {
		class: "relative flex w-full items-center gap-2"
	}, lucideIcon("clock-2", LucideClock2, {
		class: "text-muted-foreground pointer-events-none absolute left-2.5 size-4 select-none"
	}), Input({
		id: "time-to",
		type: "time",
		step: "1",
		defaultValue: "12:30:00",
		class: "appearance-none pl-8 [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	})))));
}
