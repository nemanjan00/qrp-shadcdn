// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-01: calendar-01/calendar-01.tsx.
import { state } from "@nemanjan00/qrp";
import { Calendar } from "@nemanjan00/qrp-shadcdn";
export default function Calendar01() {
	const s = state({
		date: new Date(2025, 5, 12)
	});
	return Calendar({
		mode: "single",
		defaultMonth: s.date,
		selected: () => s.date,
		onSelect: value => {
			s.date = value;
		},
		class: "rounded-lg border shadow-sm"
	});
}
