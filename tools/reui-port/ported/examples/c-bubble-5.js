// Ported from ReUI's c-bubble-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Bubble, BubbleContent, Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// Only the remainder goes in the panel, so nothing is duplicated and the
// collapsed height is a real first paragraph rather than a sliced string with
// an ellipsis glued on the end.
const lead = "Checkout slowed down at 21:40 because the connection pool hit its ceiling and every new request queued behind one that was already running.";
const rest = ["The payments worker had retried a batch of 1,200 webhook deliveries after a processor timeout, and each retry opened a connection of its own.", "We raised the pool to 60 and capped the worker at 8 concurrent deliveries. The p95 was back under 400ms four minutes later.", "The follow up is a backoff on that worker, so a single processor timeout cannot turn into a retry storm again."];
export default function Pattern() {
	const s = state({
		open: false
	});

	// The trigger wraps a real Button in its link form rather than a styled
	// span, so the fold keeps keyboard activation and a visible focus ring.
	// Base UI's render prop gives the Button the trigger's data-slot; here the
	// Button is told so (roleMarker keeps its child's own slot).
	const trigger = CollapsibleTrigger(Button({
		"data-slot": "collapsible-trigger",
		variant: "link",
		size: "sm",
		class: "w-fit px-0"
	}, () => s.open ? "Show less" : "Show more", el("span", {
		"data-open": () => String(s.open),
		class: "inline-flex transition-transform data-[open=true]:rotate-180"
	}, lucideIcon("chevron-down", ChevronDown, {
		"aria-hidden": "true",
		class: "size-4"
	}))));

	return el("div", {
		class: "mx-auto flex w-full max-w-sm flex-col gap-4"
	}, Bubble({
		variant: "default",
		align: "end"
	}, BubbleContent("Why did checkout slow down last night?")), Bubble({
		variant: "muted"
	}, BubbleContent(Collapsible({
		open: () => s.open,
		onOpenChange: value => {
			s.open = value;
		}
	}, el("div", {
		class: "flex flex-col gap-2"
	}, el("p", {}, lead), CollapsibleContent(el("div", {
		class: "flex flex-col gap-2"
	}, rest.map(paragraph => el("p", {}, paragraph)))), trigger)))));
}
