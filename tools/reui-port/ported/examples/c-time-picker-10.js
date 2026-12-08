// Ported from ReUI's c-time-picker-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { uid, Field, FieldDescription, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { TimePicker } from "@nemanjan00/qrp-shadcdn/reui/time-picker";
export default function Pattern() {
	const id = uid("shift");
	/* Only a committed value reaches this state. Column picks, Now and Clear
     stay a draft in the popover until OK, and closing it discards them, so
     the roster never sees a half-made change. */
	const s = state({
		shiftStart: "08:00"
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-xs flex-col gap-3"
	}, Field(FieldLabel({
		id: `${id}-label`,
		for: id
	}, "Shift start"), TimePicker({
		id: id,
		"aria-labelledby": `${id}-label`,
		"aria-describedby": `${id}-hint`,
		value: () => s.shiftStart,
		onValueChange: value => {
			s.shiftStart = value;
		},
		minuteStep: 15,
		requireConfirm: true
	}), FieldDescription({
		id: `${id}-hint`
	}, "Changes apply when you press OK.")), el("p", {
		role: "status",
		class: "text-muted-foreground text-sm"
	}, () => s.shiftStart ? `Shift starts at ${s.shiftStart}` : "No shift start set"));
}
