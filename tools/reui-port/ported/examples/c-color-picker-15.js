// Ported from ReUI's c-color-picker-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@nemanjan00/qrp-shadcdn";
import { ColorPicker, ColorPickerContent, ColorPickerInput } from "@nemanjan00/qrp-shadcdn/reui/color-picker";
export default function Pattern() {
	/* React's useId: any page-unique id. */
	const id = "brand-color";
	const s = state({
		invalid: false,
		saved: null
	});
	return /* `noValidate`: the Field draws the error, not the browser bubble. */el("form", {
		noValidate: true,
		class: "mx-auto w-full max-w-sm",
		onsubmit: event => {
			event.preventDefault();
			/* The picker submits its value under `name`, or "" while empty. */
			const color = String(new FormData(event.currentTarget).get("brandColor") ?? "");
			s.invalid = !color;
			s.saved = color || null;
		},
		onreset: () => {
			/* The picker returns to its default (empty) on the same reset. */
			s.invalid = false;
			s.saved = null;
		}
	}, FieldGroup(Field({
		"data-invalid": () => (s.invalid ? "true" : undefined)
	}, FieldLabel({
		for: id
	}, "Brand color"), ColorPicker({
		id: id,
		name: "brandColor",
		required: true,
		invalid: () => s.invalid,
		"aria-describedby": `${id}-hint`,
		onValueChange: next => {
			if (next) s.invalid = false;
		}
	}, ColorPickerInput({
		placeholder: "Type or pick a color"
	}), ColorPickerContent()), () => s.invalid ? FieldError({
		id: `${id}-hint`
	}, "Choose a brand color to continue.") : FieldDescription({
		id: `${id}-hint`
	}, "Used on the login page, emails and invoices.")), el("div", {
		class: "flex items-center gap-2"
	}, Button({
		type: "submit"
	}, "Save"), Button({
		type: "reset",
		variant: "outline"
	}, "Reset"), el("p", {
		role: "status",
		class: "text-muted-foreground ms-auto min-w-0 truncate text-sm"
	}, () => s.saved && `Saved ${s.saved.toUpperCase()}`))));
}
