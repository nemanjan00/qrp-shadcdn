// Ported from ReUI's c-field-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
// radix-vega's SelectContent defaults to position "item-aligned"; qrp-shadcdn's to "popper".
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-lg"
	}, FieldGroup(Field({
		orientation: "responsive"
	}, FieldLabel({
		for: "resp-first"
	}, "First Name"), Input({
		id: "resp-first",
		placeholder: "First name"
	})), Field({
		orientation: "responsive"
	}, FieldLabel({
		for: "resp-last"
	}, "Last Name"), Input({
		id: "resp-last",
		placeholder: "Last name"
	})), Field({
		orientation: "responsive"
	}, FieldLabel({
		for: "resp-email"
	}, "Email"), Input({
		id: "resp-email",
		type: "email",
		placeholder: "you@example.com"
	})), Field({
		orientation: "responsive"
	}, FieldLabel({
		for: "resp-role"
	}, "Role"), Select({
		defaultValue: "member"
	}, SelectTrigger({
		id: "resp-role"
	}, SelectValue({
		placeholder: "Select role"
	})), SelectContent({
		position: "item-aligned"
	}, SelectItem({
		value: "admin"
	}, "Admin"), SelectItem({
		value: "member"
	}, "Member"), SelectItem({
		value: "viewer"
	}, "Viewer")))), FieldSeparator(), FieldDescription("The invited member will receive an email with a link to join."), el("div", {
		class: "flex justify-end gap-2"
	}, Button({
		variant: "outline"
	}, "Cancel"), Button("Send Invite"))));
}
