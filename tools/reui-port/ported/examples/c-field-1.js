// Ported from ReUI's c-field-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldDescription, FieldGroup, FieldLabel, Input, InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, FieldGroup(Field(FieldLabel({
		for: "profile-name"
	}, "Full Name ", el("span", {
		class: "text-destructive"
	}, "*")), Input({
		id: "profile-name",
		placeholder: "Enter your full name",
		required: true
	}), FieldDescription("This name will be displayed on your public profile.")), Field(FieldLabel({
		for: "profile-username"
	}, "Username"), InputGroup(InputGroupAddon(InputGroupText("@")), InputGroupInput({
		id: "profile-username",
		placeholder: "username"
	})), FieldDescription({
		class: "text-success"
	}, "Username is available.")), Field({
		"data-invalid": "true"
	}, FieldLabel({
		for: "profile-email"
	}, "Email Address"), InputGroup(InputGroupInput({
		id: "profile-email",
		placeholder: "email"
	}), InputGroupAddon({
		align: "inline-end"
	}, InputGroupText("@gmail.com"))), FieldDescription("Please enter a valid email address."))));
}
