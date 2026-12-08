// Ported from ReUI's c-input-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, Input } from "@nemanjan00/qrp-shadcdn";
import { Eye as LucideEye, EyeOff as LucideEyeOff } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		isVisible: false
	});
	const toggleVisibility = () => {
		s.isVisible = !s.isVisible;
	};
	return Field({
		class: "w-full max-w-xs"
	}, el("div", {
		class: "flex items-center justify-between"
	}, FieldLabel({
		for: "password-link"
	}, "Password"), el("a", {
		href: "#",
		class: "text-primary text-xs font-medium hover:underline"
	}, "Forgot password?")), el("div", {
		class: "relative"
	}, Input({
		id: "password-link",
		type: () => s.isVisible ? "text" : "password",
		class: "pe-9"
	}), el("button", {
		"aria-label": () => s.isVisible ? "Hide password" : "Show password",
		"aria-pressed": () => String(s.isVisible),
		class: "text-muted-foreground/80 hover:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 absolute inset-y-0 end-0 flex h-full w-9 items-center justify-center rounded-e-md transition-[color,box-shadow] outline-none focus:z-10 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
		onclick: toggleVisibility,
		type: "button"
	}, () => s.isVisible ? lucideIcon("eye-off", LucideEyeOff, {
		"aria-hidden": "true"
	}) : lucideIcon("eye", LucideEye, {
		"aria-hidden": "true"
	}))));
}
