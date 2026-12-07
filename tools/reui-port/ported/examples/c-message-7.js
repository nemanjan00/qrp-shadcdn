// Ported from ReUI's c-message-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, onDispose, when } from "@nemanjan00/qrp";
import { Bubble, BubbleContent, Button, Marker, MarkerContent, MarkerIcon, Message, MessageContent, MessageFooter, Spinner } from "@nemanjan00/qrp-shadcdn";
const ANSWER = "The tax service began retrying every confirm call at 14:05, twice at 400ms each, so p95 on POST /api/checkout/confirm went from 240ms to 3.1s. The database was never the bottleneck: connection wait stayed under 5ms for the whole window. Rolling the tax client back to 1.8.3 at 14:41 returned p95 to 260ms within two minutes.";
const PENDING_MS = 900;
const STEP_MS = 24;
const STEP_CHARS = 4;

/*
 * Announcing every chunk turns the reply into a stutter, so one live region
 * carries the two states worth interrupting for. It is a permanent child, not
 * swapped in with its text: a region inserted with its content is not read.
 */
export default function Pattern() {
	const s = state({
		revealed: 0
	});
	effect(() => {
		if (s.revealed >= ANSWER.length) return;
		/*
		 * Reduced motion gets the whole answer, not a faster crawl. Someone who
		 * asked for less movement wants the text, not the same effect rushed.
		 */
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			s.revealed = ANSWER.length;
			return;
		}
		const id = window.setTimeout(() => {
			s.revealed = Math.min(s.revealed + STEP_CHARS, ANSWER.length);
		}, s.revealed === 0 ? PENDING_MS : STEP_MS);
		onDispose(() => window.clearTimeout(id));
	});
	const done = () => s.revealed >= ANSWER.length;
	return el("div", {
		class: "mx-auto flex w-full max-w-2xl flex-col gap-6"
	}, Message({
		align: "end"
	}, MessageContent(Bubble({
		variant: "muted"
	}, BubbleContent("Why did eu-west checkout latency spike at 14:05?")))), Message(MessageContent(el("span", {
		role: "status",
		class: "sr-only"
	}, () => done() ? "Reply ready" : s.revealed === 0 ? "Generating reply" : ""), Bubble({
		variant: "ghost",
		"aria-busy": () => String(!done())
	}, BubbleContent(when(() => s.revealed === 0, () => Marker(MarkerIcon(Spinner()), MarkerContent(el("span", {
		class: "animate-pulse motion-reduce:animate-none"
	}, "Reading the 14:00 to 14:10 trace..."))), () => el("p", {
		class: "whitespace-pre-wrap"
	}, () => ANSWER.slice(0, s.revealed), when(() => !done(), () => el("span", {
		"aria-hidden": "true",
		class: "bg-foreground ms-0.5 inline-block h-[1em] w-0.5 translate-y-0.5"
	})))))), MessageFooter({
		class: "gap-2"
	}, el("span", {
		class: "tabular-nums"
	}, "14:45"), Button({
		type: "button",
		variant: "ghost",
		size: "xs",
		onclick: () => {
			s.revealed = 0;
		}
	}, "Replay")))));
}
