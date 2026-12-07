// Ported from ReUI's c-bubble-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Bubble, BubbleContent, BubbleReactions, Button, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		reacted: false
	});

	// Derived on read, never mirrored into a second piece of state.
	const cheers = () => s.reacted ? 4 : 3;
	return (// The pill rings itself in the card colour, so these bubbles sit on a Card.
	// On the raw page background that ring reads as a lighter halo in dark.
		Card({
			class: "w-full max-w-sm"
		}, CardContent({
			class: "flex flex-col gap-8"
		}, Bubble({
			variant: "secondary"
		}, BubbleContent("The new empty state shipped behind the flag."), BubbleReactions({
			role: "img",
			"aria-label": "Reactions: thumbs up, party popper, and 2 more"
		}, el("span", {}, "👍"), el("span", {}, "🎉"), el("span", {}, "+2"))), Bubble({
			variant: "default",
			align: "end"
		}, BubbleContent("Rolling it out to the beta workspaces now."), BubbleReactions({
			align: "start"
		}, Button({
			variant: "ghost",
			size: "xs",
			class: "hover:bg-foreground/10 dark:hover:bg-foreground/15 rounded-[inherit]",
			"aria-pressed": () => String(s.reacted),
			"aria-label": () => `React with a party popper, ${cheers()} so far`,
			onclick: () => {
				s.reacted = !s.reacted;
			}
		}, el("span", {
			"aria-hidden": "true"
		}, "🎉"), el("span", {
			class: "group-aria-pressed/button:text-primary tabular-nums"
		}, cheers)))), Bubble({
			variant: "muted"
		}, BubbleContent("Docs update is queued for tomorrow."), BubbleReactions({
			side: "top",
			align: "start",
			role: "img",
			"aria-label": "Reaction: eyes"
		}, el("span", {}, "👀")))))
	);
}
