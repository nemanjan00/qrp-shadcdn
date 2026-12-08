// Ported from ReUI's c-calendar-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { addDays, subDays } from "date-fns";

export default function Pattern() {
	const today = new Date();
	const s = state({
		date: [subDays(today, 17), addDays(today, 2), addDays(today, 6), addDays(today, 8)]
	});

	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		mode: "multiple",
		// react-day-picker opens on today's month; qrp-shadcdn's Calendar opens
		// on the first selected day unless a month is given.
		defaultMonth: today,
		onSelect: (value) => {
			s.date = value;
		},
		selected: () => s.date
	})));
}
