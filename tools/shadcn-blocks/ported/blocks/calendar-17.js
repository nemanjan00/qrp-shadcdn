// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-17: calendar-17/calendar-17.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent, CardFooter, Input, Label } from "@nemanjan00/qrp-shadcdn";
export default function Calendar17() {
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
		class: "bg-transparent p-0 [--cell-size:2.8rem]"
	})), CardFooter({
		class: "*:[div]:w-full flex gap-2 border-t px-4 pb-0 pt-4"
	}, el("div", {
		class: "flex-1"
	}, Label({
		for: "time-from",
		class: "sr-only"
	}, "Start Time"), Input({
		id: "time-from",
		type: "time",
		step: "1",
		defaultValue: "10:30:00",
		class: "appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	})), el("span", {}, "-"), el("div", {
		class: "flex-1"
	}, Label({
		for: "time-to",
		class: "sr-only"
	}, "End Time"), Input({
		id: "time-to",
		type: "time",
		step: "1",
		defaultValue: "12:30:00",
		class: "appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
	}))));
}
