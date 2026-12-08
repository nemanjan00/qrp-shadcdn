// Ported from ReUI's c-input-23 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, Input, uid } from "@nemanjan00/qrp-shadcdn";
import { Check as LucideCheck, Eye as LucideEye, EyeOff as LucideEyeOff, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const requirements = [{
	regex: /.{8,}/,
	text: "At least 8 characters"
}, {
	regex: /[0-9]/,
	text: "At least 1 number"
}, {
	regex: /[a-z]/,
	text: "At least 1 lowercase letter"
}, {
	regex: /[A-Z]/,
	text: "At least 1 uppercase letter"
}, {
	regex: /[!@#$%^&*(),.?":{}|<>]/,
	text: "At least 1 special character"
}];
const getStrengthColor = score => {
	if (score === 0) return "bg-border";
	if (score <= 1) return "bg-red-500";
	if (score <= 2) return "bg-orange-500";
	if (score <= 3) return "bg-amber-500";
	if (score <= 4) return "bg-green-500";
	return "bg-emerald-500";
};
const getStrengthText = score => {
	if (score === 0) return "Enter a password";
	if (score <= 2) return "Weak security";
	if (score <= 4) return "Medium security";
	return "Strong security";
};
export default function Pattern() {
	const id = uid("password");
	const s = state({
		password: "",
		isVisible: false
	});
	const toggleVisibility = () => {
		s.isVisible = !s.isVisible;
	};
	// Derived on read: the requirement rows and the score follow s.password.
	const isMet = req => req.regex.test(s.password);
	const strengthScore = () => requirements.filter(isMet).length;
	return el("div", {
		class: "w-full max-w-xs"
	}, Field(FieldLabel({
		for: id
	}, "Secure Password"), el("div", {
		class: "relative"
	}, Input({
		"aria-describedby": `${id}-description`,
		class: "pe-9",
		id: id,
		oninput: e => {
			s.password = e.target.value;
		},
		placeholder: "Create a strong password",
		type: () => s.isVisible ? "text" : "password",
		value: () => s.password
	}), el("button", {
		"aria-controls": "password",
		"aria-label": () => s.isVisible ? "Hide password" : "Show password",
		"aria-pressed": () => String(s.isVisible),
		class: "text-muted-foreground/80 hover:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 absolute inset-y-0 end-0 flex h-full w-9 items-center justify-center rounded-e-md transition-[color,box-shadow] outline-none focus:z-10 focus-visible:ring-[3px] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
		onclick: toggleVisibility,
		type: "button"
	}, () => s.isVisible ? lucideIcon("eye-off", LucideEyeOff, {
		"aria-hidden": "true"
	}) : lucideIcon("eye", LucideEye, {
		"aria-hidden": "true"
	})))), el("div", {
		"aria-label": "Password strength",
		"aria-valuemax": "5",
		"aria-valuemin": "0",
		"aria-valuenow": () => String(strengthScore()),
		class: "mt-3 mb-4 flex gap-1",
		role: "progressbar"
	}, [...Array(5)].map((_, i) => el("div", {
		class: () => `h-1 flex-1 rounded-full transition-colors duration-500 ${i < strengthScore() ? getStrengthColor(strengthScore()) : "bg-border"}`
	}))), el("div", {
		class: "mb-3 flex items-center justify-between"
	}, el("p", {
		class: "text-foreground text-sm font-medium",
		id: `${id}-description`
	}, () => getStrengthText(strengthScore())), el("span", {
		class: "text-muted-foreground text-xs"
	}, () => String(strengthScore()), "/5 requirements met")), el("ul", {
		"aria-label": "Password requirements",
		class: "space-y-1.5"
	}, requirements.map(req => el("li", {
		class: "flex items-center gap-1"
	}, () => isMet(req) ? lucideIcon("check", LucideCheck, {
		class: "size-3.5 text-emerald-500",
		"aria-hidden": "true"
	}) : lucideIcon("x", LucideX, {
		class: "text-muted-foreground/60 size-3.5",
		"aria-hidden": "true"
	}), el("span", {
		class: () => `text-xs transition-colors ${isMet(req) ? "text-emerald-600" : "text-muted-foreground"}`
	}, req.text, el("span", {
		class: "sr-only"
	}, () => isMet(req) ? " - Requirement met" : " - Requirement not met"))))));
}
