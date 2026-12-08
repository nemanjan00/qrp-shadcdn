// Ported from ReUI's c-calendar-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { addDays } from "date-fns";
export default function Pattern() {
	const today = new Date();
	const selectedDay = addDays(today, -28);
	const s = state({
		month: selectedDay,
		date: selectedDay
	});
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		mode: "single",
		month: () => s.month,
		onMonthChange: value => {
			s.month = value;
		},
		onSelect: value => {
			s.date = value;
		},
		selected: () => s.date
	}), Button({
		class: "mb-2 ml-4",
		onclick: () => {
			s.date = today;
			s.month = today;
		},
		size: "sm",
		variant: "outline"
	}, "Current today")));
}
