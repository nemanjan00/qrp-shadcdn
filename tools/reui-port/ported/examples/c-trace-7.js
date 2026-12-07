// Ported from ReUI's c-trace-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { batch, effect, el, onDispose, state, untracked, when } from "@nemanjan00/qrp";
import { Button, Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle } from "@nemanjan00/qrp-shadcdn";
import { BookOpen, Package, Search, Sparkles, Truck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const LOOKUPS = [{
	id: "order",
	pending: "Look up order #48213",
	running: "Looking up order #48213",
	done: "Looked up order #48213",
	finding: "Shipped Oct 9",
	href: "#",
	icon: "order"
}, {
	id: "carrier",
	pending: "Check carrier tracking for 1Z84F0",
	running: "Checking carrier tracking for 1Z84F0",
	done: "Checked carrier tracking for 1Z84F0",
	finding: "Held at Louisville hub",
	icon: "truck"
}, {
	id: "policy",
	pending: "Read the late delivery policy",
	running: "Reading the late delivery policy",
	done: "Read the late delivery policy",
	finding: "Section 4.2",
	href: "#",
	icon: "policy"
}];
const DRAFTS = ["Hi Dana, your order is held in Louisville until Friday. I've refunded your $12 shipping.", "Hi Dana, a carrier delay holds your order until Friday. Your $12 shipping is refunded."];

// The lookups fold into one row and the draft opens in the row after them.
export default function Pattern() {
	const s = state({
		draft: 0,
		// Lookups finished in the current pass. Equal to LOOKUPS.length when idle.
		finished: LOOKUPS.length,
		stepsOpen: undefined,
		inserted: false
	});
	const busy = () => s.finished < LOOKUPS.length;
	let timer = null;
	const stopTimer = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};
	onDispose(stopTimer);
	effect(() => {
		const finished = s.finished;
		untracked(stopTimer);
		if (finished >= LOOKUPS.length) return;
		timer = setTimeout(() => {
			s.finished = finished + 1;
		}, 700);
	});

	// Both buttons disable while a pass runs, so focus moves to the status line.
	function regenerate() {
		status.focus();
		batch(() => {
			s.inserted = false;
			s.stepsOpen = undefined;
			s.finished = 0;
			s.draft = (s.draft + 1) % DRAFTS.length;
		});
	}
	const status = el("p", {
		role: "status",
		tabindex: -1,
		class: "text-muted-foreground ml-auto text-xs outline-none"
	}, () => busy() ? "Drafting a new reply" : s.inserted ? "Added to the composer" : "");
	return el("div", {
		class: "flex w-full max-w-md flex-col gap-4 text-sm"
	}, Trace(TraceCollapsible({
		open: () => s.stepsOpen ?? busy(),
		onOpenChange: open => {
			s.stepsOpen = open;
		}
	}, TraceCollapsibleTrigger(TraceLine({
		status: () => busy() ? "running" : undefined
	}, TraceIcon(lucideIcon("search", Search, {})), TraceTitle(() => busy() ? "Checking the order" : "Checked the order and policy"), TraceDescription(() => busy() ? `${s.finished} of ${LOOKUPS.length}` : `${LOOKUPS.length} lookups`))), TraceCollapsibleContent(Trace(LOOKUPS.map((lookup, index) => {
		const lookupState = () => index < s.finished ? "done" : index === s.finished ? "running" : "pending";
		const line = () => TraceLine({
			status: () => lookupState() === "done" ? undefined : lookupState()
		}, TraceIcon(LookupGlyph({
			icon: lookup.icon
		})), TraceTitle(() => lookup[lookupState()]), () => lookupState() === "done" ? TraceDescription(lookup.finding) : null);
		// Only a finished lookup with a record behind it links out.
		return when(() => lookupState() === "done" && Boolean(lookup.href), () => el("a", {
			href: lookup.href
		}, line()), line);
	})))), when(busy, () => TraceLine({
		status: "pending"
	}, TraceIcon(DraftGlyph()), TraceTitle("Draft a reply to Dana")), () => TraceCollapsible({
		defaultOpen: true
	}, TraceCollapsibleTrigger(TraceLine(TraceIcon(DraftGlyph()), TraceTitle("Drafted a reply to Dana"))), TraceCollapsibleContent(el("p", {
		class: "text-foreground text-pretty"
	}, () => DRAFTS[s.draft]))))), el("div", {
		class: "flex items-center gap-2"
	}, Button({
		size: "sm",
		disabled: busy,
		onclick: () => {
			s.inserted = true;
		}
	}, "Insert reply"), Button({
		size: "sm",
		variant: "outline",
		disabled: busy,
		onclick: regenerate
	}, "Regenerate"), status));
}
function DraftGlyph() {
	return lucideIcon("sparkles", Sparkles, {});
}
function LookupGlyph({
	icon
}) {
	switch (icon) {
		case "order":
			return lucideIcon("package", Package, {});
		case "truck":
			return lucideIcon("truck", Truck, {});
		case "policy":
			return lucideIcon("book-open", BookOpen, {});
	}
}
