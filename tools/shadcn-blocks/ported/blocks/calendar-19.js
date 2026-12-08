// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-19: calendar-19/calendar-19.tsx.
import { state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, CardFooter } from "@nemanjan00/qrp-shadcdn";
import { addDays } from "date-fns";
export default function Calendar19() {
	const s = state({
		date: new Date(2025, 5, 12)
	});
	return Card({
		class: "max-w-[300px] py-4"
	}, CardContent({
		class: "px-4"
	}, Calendar({
		mode: "single",
		selected: () => s.date,
		onSelect: value => {
			s.date = value;
		},
		defaultMonth: s.date,
		class: "bg-transparent p-0 [--cell-size:2.375rem]"
	})), CardFooter({
		class: "flex flex-wrap gap-2 border-t px-4 pb-0 pt-4"
	}, [{
		label: "Today",
		value: 0
	}, {
		label: "Tomorrow",
		value: 1
	}, {
		label: "In 3 days",
		value: 3
	}, {
		label: "In a week",
		value: 7
	}, {
		label: "In 2 weeks",
		value: 14
	}].map(preset => Button({
		variant: "outline",
		size: "sm",
		class: "flex-1",
		onclick: () => {
			const newDate = addDays(new Date(), preset.value);
			s.date = newDate;
		}
	}, preset.label))));
}
