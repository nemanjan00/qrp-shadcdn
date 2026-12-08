// Ported from ReUI's c-date-selector-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { DateSelector } from "@nemanjan00/qrp-shadcdn/reui/date-selector";
import { format } from "date-fns";
export default function Pattern() {
	const s = state({
		value: undefined
	});
	return el("div", {
		class: "flex w-full flex-col items-center gap-5"
	}, Card({
		class: "p-0"
	}, CardContent({
		class: "p-3"
	}, DateSelector({
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		},
		label: "Due date",
		inputHint: "Try: 2025, Q4, 05/10/2025"
	}))), () => s.value ? el("pre", {
		class: "bg-muted w-full overflow-auto rounded-md p-3 font-mono text-xs md:w-[500px]"
	}, () => JSON.stringify(s.value, (key, val) => {
		if (val instanceof Date) {
			return format(val, "MM/dd/yyyy");
		}
		return val;
	}, 2)) : el("div", {
		class: "text-muted-foreground text-sm"
	}, "No value selected. Select a date to see the debug information."));
}
