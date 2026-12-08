// Ported from ReUI's c-calendar-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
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
		classNames: {
			day: "relative before:absolute before:inset-y-px before:inset-x-0 [&.range-start:not(.range-end):before]:bg-linear-to-r before:from-transparent before:from-50% before:to-accent before:to-50% [&.range-end:not(.range-start):before]:bg-linear-to-l",
			day_button: "!rounded-full group-[.range-start:not(.range-end)]:rounded-e-full group-[.range-end:not(.range-start)]:rounded-s-full"
		},
		mode: "range",
		onSelect: value => {
			s.date = value;
		},
		selected: () => s.date
	})));
}
