// Ported from ReUI's c-calendar-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		date: new Date()
	});
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		components: {
			// `children` (the formatted number) is replaced by the plain one.
			WeekNumber: ({
				week,
				children: _formatted,
				...props
			}) => {
				return el("th", props, el("span", {
					class: "text-muted-foreground inline-flex size-8 items-center justify-center text-sm font-normal"
				}, week.weekNumber));
			}
		},
		fixedWeeks: true,
		mode: "single",
		onSelect: (value) => {
			s.date = value;
		},
		selected: () => s.date,
		showWeekNumber: true
	})));
}
