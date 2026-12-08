// Ported from ReUI's c-calendar-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Calendar, CalendarDayButton } from "@nemanjan00/qrp-shadcdn";
function getPriceForDate(date) {
	const seed = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
	const val = (seed * 9301 + 49297) % 233280;
	return Math.floor(50 + val / 233280 * 200);
}
export default function Pattern() {
	const s = state({
		date: new Date()
	});
	return Calendar({
		mode: "single",
		selected: () => s.date,
		onSelect: (value) => {
			s.date = value;
		},
		showOutsideDays: false,
		class: "rounded-lg border [--cell-size:--spacing(12)]",
		components: {
			DayButton: ({
				children,
				modifiers,
				day,
				...props
			}) => {
				const price = getPriceForDate(day.date);
				const isGreen = price < 100;
				return CalendarDayButton({
					day: day,
					modifiers: modifiers,
					...props
				}, children, !modifiers.outside && el("span", {
					class: isGreen ? "text-green-600 dark:text-green-400" : ""
				}, "$", price));
			}
		}
	});
}
