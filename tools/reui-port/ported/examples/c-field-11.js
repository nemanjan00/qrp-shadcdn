// Ported from ReUI's c-field-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput } from "@nemanjan00/qrp-shadcdn";
import { Lock as LucideLock, Mail as LucideMail } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, FieldGroup(Field({
		"data-invalid": "true"
	}, FieldLabel({
		for: "val-email"
	}, "Email ", el("span", {
		class: "text-destructive"
	}, "*")), InputGroup(InputGroupAddon(lucideIcon("mail", LucideMail, {
		"aria-hidden": "true"
	})), InputGroupInput({
		id: "val-email",
		type: "email",
		defaultValue: "invalid-email",
		placeholder: "you@example.com"
	})), FieldError("Please enter a valid email address.")), Field({
		"data-invalid": "true"
	}, FieldLabel({
		for: "val-password"
	}, "Password ", el("span", {
		class: "text-destructive"
	}, "*")), InputGroup(InputGroupAddon(lucideIcon("lock", LucideLock, {
		"aria-hidden": "true"
	})), InputGroupInput({
		id: "val-password",
		type: "password",
		defaultValue: "short",
		placeholder: "Enter password"
	})), FieldError({
		errors: [{
			message: "Must be at least 8 characters."
		}, {
			message: "Must contain at least one number."
		}]
	})), Field(FieldLabel({
		for: "val-confirm"
	}, "Confirm Password"), InputGroup(InputGroupAddon(lucideIcon("lock", LucideLock, {
		"aria-hidden": "true"
	})), InputGroupInput({
		id: "val-confirm",
		type: "password",
		placeholder: "Repeat password"
	})), FieldDescription("Re-enter your password to confirm.")), Button({
		class: "w-full"
	}, "Create Account")));
}
