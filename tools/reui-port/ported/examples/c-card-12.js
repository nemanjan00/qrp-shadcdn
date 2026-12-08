// Ported from ReUI's c-card-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Field, FieldGroup, FieldLabel, FieldSeparator, Input, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@nemanjan00/qrp-shadcdn";
import { Eye as LucideEye, EyeOff as LucideEyeOff } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// lucide dropped its brand icons (Github among them); this is the last
// published path data, so the port still draws the mark.
const LucideGithub = [["path", {
	d: "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"
}], ["path", {
	d: "M9 18c-4.51 2-5-2-7-2"
}]];
export default function Pattern() {
	const s = state({
		isVisible: false
	});
	return Card({
		class: "mx-auto w-full max-w-xs"
	}, CardHeader(CardTitle("Sign in"), CardDescription("Enter your email and password to access your account")), CardContent(el("form", {
		onsubmit: e => e.preventDefault(),
		class: "grid gap-6"
	}, FieldGroup(Field(FieldLabel({
		for: "email-12"
	}, "Email address"), Input({
		id: "email-12",
		type: "email",
		placeholder: "name@example.com",
		required: true
	})), Field(el("div", {
		class: "flex items-center justify-between"
	}, FieldLabel({
		for: "password-12"
	}, "Password"), el("a", {
		href: "#",
		class: "text-muted-foreground text-xs underline-offset-4 hover:underline"
	}, "Forgot password?")), InputGroup(InputGroupInput({
		id: "password-12",
		placeholder: "Password",
		type: () => s.isVisible ? "text" : "password",
		required: true
	}), InputGroupAddon({
		align: "inline-end"
	}, InputGroupButton({
		size: "icon-sm",
		"aria-label": () => s.isVisible ? "Hide password" : "Show password",
		onclick: () => s.isVisible = !s.isVisible
	}, () => s.isVisible ? lucideIcon("eye-off", LucideEyeOff, {
		"aria-hidden": "true"
	}) : lucideIcon("eye", LucideEye, {
		"aria-hidden": "true"
	})))))), el("div", {
		class: "flex flex-col gap-6"
	}, Button({
		type: "submit",
		class: "w-full"
	}, "Sign in"), FieldSeparator({
		class: "text-xs"
	}, "Or continue with"), Button({
		variant: "outline",
		class: "w-full"
	}, lucideIcon("github", LucideGithub, {
		"aria-hidden": "true"
	}), "Github")))), CardFooter(el("p", {
		class: "text-muted-foreground w-full text-center text-xs"
	}, "By clicking continue, you agree to our", " ", el("a", {
		href: "#",
		class: "hover:text-primary underline underline-offset-4"
	}, "Terms of Service"))));
}
