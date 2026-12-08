// Ported from ReUI's c-calendar-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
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
			day_button: "!rounded-full"
		},
		mode: "single",
		onSelect: value => {
			s.date = value;
		},
		selected: () => s.date
	})));
}
