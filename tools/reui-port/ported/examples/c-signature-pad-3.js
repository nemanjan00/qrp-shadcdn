// Ported from ReUI's c-signature-pad-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { uid, Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Input } from "@nemanjan00/qrp-shadcdn";
import { SignaturePad, SignaturePadArea, SignaturePadGuide } from "@nemanjan00/qrp-shadcdn/reui/signature-pad";
export default function Pattern() {
	const id = uid("signature");
	const s = state({
		invalid: false,
		submitted: null
	});
	return el("form", {
		noValidate: true,
		class: "mx-auto w-full max-w-md",
		onsubmit: event => {
			event.preventDefault();
			const data = new FormData(event.currentTarget);
			/* The pad writes an SVG data URL into the form under its `name`. */
			const signature = String(data.get("signature") ?? "");
			s.invalid = !signature;
			s.submitted = signature ? {
				name: String(data.get("name") ?? "").trim() || "Unnamed signer",
				size: new Blob([signature]).size
			} : null;
		},
		onReset: () => {
			s.invalid = false;
			s.submitted = null;
		}
	}, FieldGroup(Field(FieldLabel({
		for: `${id}-name`
	}, "Full name"), Input({
		id: `${id}-name`,
		name: "name",
		autocomplete: "name",
		placeholder: "Maya Chen"
	})), Field({
		"data-invalid": () => (s.invalid ? "true" : undefined)
	}, FieldLabel({
		id: `${id}-label`
	}, "Signature"), SignaturePad({
		name: "signature",
		format: "svg",
		required: true,
		onStrokeStart: () => s.invalid = false
	}, SignaturePadArea({
		"aria-labelledby": `${id}-label`,
		"aria-describedby": `${id}-hint`,
		"aria-invalid": () => (s.invalid ? "true" : undefined)
	}, SignaturePadGuide())), () => s.invalid ? FieldError({
		id: `${id}-hint`
	}, "Sign above to continue.") : FieldDescription({
		id: `${id}-hint`
	}, "Use a mouse, a finger or a stylus.")), el("div", {
		class: "flex items-center gap-2"
	}, Button({
		type: "submit"
	}, "Submit"), Button({
		type: "reset",
		variant: "outline"
	}, "Reset"), el("p", {
		role: "status",
		class: "text-muted-foreground ms-auto min-w-0 truncate text-sm"
	}, () => s.submitted && `Signed by ${s.submitted.name}, ${(s.submitted.size / 1024).toFixed(1)} KB SVG`))));
}
