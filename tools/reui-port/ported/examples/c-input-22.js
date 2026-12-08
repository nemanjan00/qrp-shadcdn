// Ported from ReUI's c-input-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, Input, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { AlertTriangle as LucideAlertTriangle, CircleCheck as LucideCircleCheck, Info as LucideInfo } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const countMet = pass => [pass.length >= 8, /[0-9]/.test(pass), /[!@#$%^&*]/.test(pass)].filter(Boolean).length;
const statusIcon = (icon, name) => lucideIcon(name, icon, {
	class: "size-3.5 shrink-0"
});
export default function Pattern() {
	const id = uid("password");
	const s = state({
		password: ""
	});
	// Derived on read, so the hint follows every keystroke.
	const metCount = () => countMet(s.password);
	const getHint = () => {
		if (!s.password) {
			return "Use 8+ characters with a number and a special character.";
		}
		if (metCount() === 3) {
			return "Strong password. You're all set!";
		}
		if (metCount() === 2) {
			return "Almost there! Add the missing requirement.";
		}
		return "Weak password. Include 8+ characters, a number, and a special character.";
	};
	const getStatus = () => {
		if (!s.password) return {
			color: "text-muted-foreground",
			icon: () => statusIcon(LucideInfo, "info")
		};
		if (metCount() === 3) return {
			color: "text-emerald-500",
			icon: () => statusIcon(LucideCircleCheck, "circle-check")
		};
		if (metCount() === 2) return {
			color: "text-amber-500",
			icon: () => statusIcon(LucideAlertTriangle, "alert-triangle")
		};
		return {
			color: "text-destructive",
			icon: () => statusIcon(LucideAlertTriangle, "alert-triangle")
		};
	};
	return Field({
		class: "w-full max-w-xs"
	}, FieldLabel({
		for: id
	}, "Password"), Input({
		id: id,
		type: "password",
		value: () => s.password,
		oninput: e => {
			s.password = e.target.value;
		},
		placeholder: "Enter password"
	}), el("div", {
		class: () => cn("flex items-center gap-2 text-xs transition-colors duration-200", getStatus().color)
	}, () => getStatus().icon(), el("p", {}, getHint)));
}
