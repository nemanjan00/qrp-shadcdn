// Ported from ReUI's c-field-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Checkbox, Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSeparator, FieldTitle, Input, Switch, Textarea } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, FieldGroup(Field(FieldLabel({
		for: "settings-name"
	}, "Display Name ", el("span", {
		class: "text-destructive"
	}, "*")), Input({
		id: "settings-name",
		defaultValue: "Alex Johnson"
	}), FieldDescription("This is your public display name.")), Field({
		"data-invalid": "true"
	}, FieldLabel({
		for: "settings-slug"
	}, "URL Slug"), Input({
		id: "settings-slug",
		defaultValue: "alex johnson"
	}), FieldError("Slug can only contain lowercase letters, numbers, and hyphens.")), Field(el("div", {
		class: "flex items-center justify-between"
	}, FieldLabel({
		for: "settings-bio"
	}, "Bio"), el("span", {
		class: "text-muted-foreground text-xs"
	}, "24/160")), Textarea({
		id: "settings-bio",
		defaultValue: "Software engineer & open source contributor.",
		class: "min-h-[80px]"
	}), FieldDescription("Brief description for your profile.")), FieldSeparator(), Field({
		orientation: "horizontal"
	}, FieldContent(FieldTitle("Email Notifications"), FieldDescription("Receive emails about account activity.")), Switch({
		id: "settings-email-notif",
		defaultChecked: true
	})), Field({
		orientation: "horizontal"
	}, FieldContent(FieldTitle("Marketing Emails"), FieldDescription("Receive emails about new features and tips.")), Switch({
		id: "settings-marketing"
	})), FieldSeparator(), Field({
		orientation: "horizontal"
	}, Checkbox({
		id: "settings-terms"
	}), FieldContent(FieldTitle("Terms of Service"), FieldDescription("I agree to the ", el("a", {
		href: "#"
	}, "Terms of Service"), " and", " ", el("a", {
		href: "#"
	}, "Privacy Policy"), "."))), Button({
		class: "w-full"
	}, "Save Changes")));
}
