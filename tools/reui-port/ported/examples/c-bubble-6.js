// Ported from ReUI's c-bubble-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Bubble, BubbleContent, BubbleGroup, Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { ArrowUpRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// Each pickable option carries the answer it earns. One confirmation string
// shared by both would contradict whichever option it was not written for, and
// the two here ask for opposite things.
const options = [{
	id: "retry",
	label: "Retry both invoices now",
	reply: "Queued again. INV-4417 and INV-4419 go out on the next run."
}, {
	id: "hold",
	label: "Hold them until I check the addresses",
	reply: "Held. Neither invoice sends until you confirm the addresses."
}, {
	id: "log",
	label: "Open the failed invoice log",
	href: "#"
}];
export default function Pattern() {
	const s = state({
		picked: null
	});
	const chosen = () => options.find(option => option.id === s.picked);

	// The picked option and the reply it earns. max-w-full lifts the 80% cap
	// for the one bubble that carries controls.
	const answer = option => [Bubble({
		align: "end"
	}, BubbleContent(option.label)), Bubble({
		variant: "outline",
		class: "max-w-full"
	}, BubbleContent(option.reply, el("div", {
		class: "mt-3 flex flex-wrap gap-2"
	}, Button({
		size: "sm"
	}, "Check addresses"), Button({
		variant: "outline",
		size: "sm"
	}, "Notify the owner"))))];

	// `as` makes the content element itself the anchor or the button, which
	// earns the focus ring and the hover the variant already ships.
	const choice = option => Bubble({
		variant: "tinted",
		align: "end"
	}, option.href ? BubbleContent({
		as: "a",
		href: option.href
	}, option.label, lucideIcon("arrow-up-right", ArrowUpRight, {
		"aria-hidden": "true",
		class: "ms-1 inline size-4 align-text-bottom"
	})) : BubbleContent({
		as: "button",
		type: "button",
		onclick: () => {
			s.picked = option.id;
		}
	}, option.label));

	return Card({
		class: "w-full max-w-sm"
	}, CardContent({
		class: "flex flex-col gap-4"
	}, Bubble({
		variant: "muted"
	}, BubbleContent("Two invoices failed to send last night. What do you want to do?")), when(chosen, answer, () => BubbleGroup(options.map(choice)))));
}
