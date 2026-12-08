// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-18: calendar-18/calendar-18.tsx.
import { state } from "@nemanjan00/qrp";
import { Calendar } from "@nemanjan00/qrp-shadcdn";
export default function Calendar18() {
	const s = state({
		date: new Date(2025, 5, 12)
	});
	return Calendar({
		mode: "single",
		// react-day-picker opens on today's month whatever is selected;
		// qrp-shadcdn's Calendar opens on the selection unless told.
		defaultMonth: new Date(),
		selected: () => s.date,
		onSelect: value => {
			s.date = value;
		},
		class: "rounded-lg border [--cell-size:2.75rem] md:[--cell-size:3rem]",
		buttonVariant: "ghost"
	});
}
