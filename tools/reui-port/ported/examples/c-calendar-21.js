// Ported from ReUI's c-calendar-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Calendar, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
const now = new Date();
const year = now.getFullYear();
const month = now.getMonth();
const endOfMonth = new Date(year, month + 1, 0).getDate();
const from = new Date(year, month, Math.min(6, endOfMonth));
const to = new Date(year, month, Math.min(18, endOfMonth));
export default function Pattern() {
	const s = state({
		date: {
			from,
			to
		}
	});
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		mode: "range",
		numberOfMonths: 2,
		onSelect: value => {
			s.date = value;
		},
		selected: () => s.date
	})));
}
