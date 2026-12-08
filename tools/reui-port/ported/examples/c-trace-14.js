// Ported from ReUI's c-trace-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, effect, el, list, onDispose, state, untracked, when } from "@nemanjan00/qrp";
import { Button, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { Webhook } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const PAYLOAD = `{
  "id": "evt_3Q9xLm2",
  "type": "invoice.paid",
  "invoice": "in_1Q9xKt",
  "amount_paid": 18400
}`;
const HISTORY = [{
	number: 1,
	at: "14:02:11",
	ok: false,
	title: "Attempt 1 timed out after 30s",
	body: "No response from hooks.northwind.dev within 30000 ms",
	language: "bash"
}, {
	number: 2,
	at: "14:03:12",
	ok: false,
	title: "Attempt 2 failed with 500",
	body: `{ "error": "database is in recovery mode" }`,
	language: "json"
}, {
	number: 3,
	at: "14:07:40",
	ok: true,
	title: "Attempt 3 delivered, 200 in 214 ms",
	body: PAYLOAD,
	language: "json"
}];

// Resend appends an attempt instead of replacing the last one.
export default function Pattern() {
	const s = state({
		attempts: HISTORY,
		sending: false
	});
	let timer = null;
	const stopTimer = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};
	onDispose(stopTimer);
	effect(() => {
		const sending = s.sending;
		untracked(stopTimer);
		if (!sending) return;
		timer = setTimeout(() => {
			// The clock is read in the timer, never during render.
			const at = new Date().toLocaleTimeString("en-GB");
			const current = s.attempts;
			batch(() => {
				s.attempts = [...current, {
					number: current.length + 1,
					at,
					ok: true,
					title: `Attempt ${current.length + 1} delivered, 200 in 188 ms`,
					body: PAYLOAD,
					language: "json"
				}];
				s.sending = false;
			});
		}, 1400);
	});
	const status = el("p", {
		role: "status",
		tabindex: -1,
		class: "text-muted-foreground text-xs outline-none"
	}, () => s.sending ? "Sending" : `${s.attempts.length} attempts`);
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(list(() => s.attempts, attempt => attempt.number, attempt => TraceCollapsible({
		// The newest attempt starts open; defaultOpen applies on mount only.
		defaultOpen: untracked(() => attempt.number === s.attempts.length)
	}, TraceCollapsibleTrigger(TraceLine({
		status: attempt.ok ? undefined : "error"
	}, TraceIcon(lucideIcon("webhook", Webhook, {})), TraceTitle(attempt.title), TraceDescription(attempt.at))), TraceCollapsibleContent(CodeBlock({
		code: attempt.body,
		language: attempt.language,
		highlight: attempt.language === "json",
		label: attempt.ok ? "Request payload" : "Response",
		wrap: true
	})))), when(() => s.sending, () => TraceLine({
		status: "running"
	}, TraceIcon(lucideIcon("webhook", Webhook, {})), TraceTitle("Sending attempt ", untracked(() => s.attempts.length) + 1)))), el("div", {
		class: "flex items-center gap-3"
	}, Button({
		size: "sm",
		variant: "outline",
		disabled: () => s.sending,
		onclick: () => {
			s.sending = true;
			// The button disables itself, so focus moves to the status line.
			status.focus();
		}
	}, "Resend event"), status));
}
