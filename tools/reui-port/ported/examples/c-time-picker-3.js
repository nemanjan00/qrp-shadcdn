// Ported from ReUI's c-time-picker-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { uid, Field, FieldDescription, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { TimePicker, TimePickerContent, TimePickerInput } from "@nemanjan00/qrp-shadcdn/reui/time-picker";
export default function Pattern() {
	const id = uid("pickup");
	const s = state({
		value: null
	});
	return el("div", {
		class: "flex w-full max-w-xs flex-col gap-3"
	}, Field(FieldLabel({
		for: id
	}, "Pickup time"), TimePicker({
		id: id,
		minuteStep: 5,
		value: () => s.value,
		onValueChange: value => {
			s.value = value;
		},
		"aria-describedby": `${id}-description`
	}, TimePickerInput(), TimePickerContent({
		align: "end"
	})), FieldDescription({
		id: `${id}-description`
	}, "Type 930, 14:30 or 2:30 pm. Times snap to 5 minutes.")), el("p", {
		role: "status",
		class: "text-muted-foreground text-sm"
	}, () => s.value ? `Pickup at ${s.value}` : "No pickup time yet"));
}
