// Ported from ReUI's c-calendar-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { addDays } from "date-fns";
export default function Pattern() {
	const today = new Date();
	const s = state({
		date: {
			from: today,
			to: addDays(today, 5)
		}
	});
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		mode: "range",
		onSelect: value => {
			s.date = value;
		},
		selected: () => s.date
	})));
}
