/**
 * @block hero-01
 * @title Hero with email capture
 * @description A centered product hero: release pill, headline, supporting copy, an email field with a call to action and a row of trust stats.
 * @categories hero, marketing
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button, Input } from "@nemanjan00/qrp-shadcdn";
import { ArrowRight, Sparkles } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ArrowRight, Sparkles });

const STATS = [
	{ value: "12k+", label: "teams onboarded" },
	{ value: "99.98%", label: "uptime last year" },
	{ value: "4.9/5", label: "average review" }
];

export default function Hero01() {
	const s = state({ email: "", sent: false });
	const submit = (event) => {
		event.preventDefault();
		s.sent = s.email.includes("@");
	};
	return el("section", { class: "mx-auto flex w-full max-w-4xl flex-col items-center gap-8 px-4 py-16 text-center md:py-24" },
		Badge({ variant: "secondary", class: "gap-1.5 rounded-full px-3 py-1" }, I.Sparkles({ class: "size-3.5" }), "Version 3 is out — see what changed"),
		el("div", { class: "flex flex-col gap-4" },
			el("h1", { class: "text-4xl font-semibold tracking-tight text-balance md:text-6xl" }, "Ship the dashboard before the meeting ends"),
			el("p", { class: "mx-auto max-w-2xl text-lg text-muted-foreground text-balance" },
				"Composable blocks on a 5 KB reactive core. Paste a section, wire your data, and move on to the part only you can build.")),
		el("form", { class: "flex w-full max-w-md flex-col gap-2 sm:flex-row", onsubmit: submit },
			Input({ type: "email", placeholder: "you@company.com", "aria-label": "Work email", bind: [s, "email"], class: "h-10" }),
			Button({ type: "submit", size: "lg", class: "h-10" }, "Get early access", I.ArrowRight())),
		el("p", { class: "min-h-5 text-sm text-muted-foreground", "aria-live": "polite" },
			() => (s.sent ? `Thanks — we will write to ${s.email}.` : "No credit card. Cancel any time.")),
		el("dl", { class: "grid w-full max-w-2xl grid-cols-1 gap-6 border-t pt-8 sm:grid-cols-3" },
			STATS.map((stat) => el("div", { class: "flex flex-col gap-1" },
				el("dt", { class: "order-2 text-sm text-muted-foreground" }, stat.label),
				el("dd", { class: "order-1 text-3xl font-semibold tabular-nums" }, stat.value)))));
}
