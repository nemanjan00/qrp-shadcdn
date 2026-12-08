// Ported from ReUI's c-time-picker-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { uid, Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { TimePicker } from "@nemanjan00/qrp-shadcdn/reui/time-picker";
export default function Pattern() {
	const id = uid("delivery");
	const s = state({
		invalid: false,
		booked: null
	});
	return /* `noValidate`: the Field draws the error, not the browser bubble. */el("form", {
		noValidate: true,
		class: "mx-auto w-full max-w-sm",
		onsubmit: event => {
			event.preventDefault();
			/* The picker submits `HH:mm` under its `name`, or "" while empty. */
			const time = String(new FormData(event.currentTarget).get("deliveryTime") ?? "");
			s.invalid = !time;
			s.booked = time || null;
		},
		onReset: () => {
			/* The picker returns to its default (empty) on the same reset. */
			s.invalid = false;
			s.booked = null;
		}
	}, FieldGroup(Field({
		"data-invalid": () => (s.invalid ? "true" : undefined)
	}, FieldLabel({
		id: `${id}-label`,
		for: id
	}, "Delivery time"), TimePicker({
		id: id,
		name: "deliveryTime",
		required: true,
		invalid: () => s.invalid,
		minuteStep: 30,
		min: "08:00",
		max: "20:00",
		"aria-labelledby": `${id}-label`,
		"aria-describedby": `${id}-hint`,
		onValueChange: next => {
			/* A pick clears the error; emptying the field waits for Submit. */
			if (next) s.invalid = false;
		}
	}), () => s.invalid ? FieldError({
		id: `${id}-hint`
	}, "Choose a delivery time to continue.") : FieldDescription({
		id: `${id}-hint`
	}, "30-minute slots between 08:00 and 20:00.")), el("div", {
		class: "flex items-center gap-2"
	}, Button({
		type: "submit"
	}, "Submit"), Button({
		type: "reset",
		variant: "outline"
	}, "Reset"), el("p", {
		role: "status",
		class: "text-muted-foreground ms-auto min-w-0 truncate text-sm"
	}, () => s.booked && `Delivery booked for ${s.booked}`))));
}
