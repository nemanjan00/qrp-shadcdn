// Ported from ReUI's c-calendar-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Calendar, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { addDays } from "date-fns";
export default function Pattern() {
	const today = new Date();
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		disabled: [{
			before: new Date()
		}, new Date(), {
			dayOfWeek: [0, 6]
		}, {
			from: addDays(today, 14),
			to: addDays(today, 16)
		}, {
			from: addDays(today, 23),
			to: addDays(today, 24)
		}],
		excludeDisabled: true,
		mode: "range"
	})));
}
