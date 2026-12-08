// Ported from ReUI's c-calendar-18 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, CardFooter } from "@nemanjan00/qrp-shadcdn";
import { addDays } from "date-fns";
export default function Pattern() {
	const s = state({
		date: new Date(new Date().getFullYear(), 1, 12),
		currentMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
	});
	return Card({
		class: "mx-auto w-fit max-w-[300px]",
		size: "sm"
	}, CardContent(Calendar({
		mode: "single",
		selected: () => s.date,
		onSelect: value => {
			s.date = value;
		},
		month: () => s.currentMonth,
		onMonthChange: value => {
			s.currentMonth = value;
		},
		fixedWeeks: true,
		class: "p-0 [--cell-size:--spacing(9.5)]"
	})), CardFooter({
		class: "flex flex-wrap gap-2 border-t"
	}, [{
		label: "Today",
		value: 0
	}, {
		label: "Tomorrow",
		value: 1
	}, {
		label: "3 days",
		value: 3
	}, {
		label: "Week",
		value: 7
	}, {
		label: "2 weeks",
		value: 14
	}].map(preset => Button({
		variant: "outline",
		size: "sm",
		class: "flex-1",
		onclick: () => {
			const newDate = addDays(new Date(), preset.value);
			s.date = newDate;
			s.currentMonth = new Date(newDate.getFullYear(), newDate.getMonth(), 1);
		}
	}, preset.label))));
}
