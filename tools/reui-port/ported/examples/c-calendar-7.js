// Ported from ReUI's c-calendar-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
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
		classNames: {
			month_caption: "ms-2.5 justify-start",
			nav: "flex items-center w-full absolute -top-1 inset-x-0 justify-end"
		},
		mode: "single",
		onSelect: value => {
			s.date = value;
		},
		selected: () => s.date
	})));
}
