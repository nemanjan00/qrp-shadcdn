// Ported from ReUI's c-hover-card-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, HoverCard, HoverCardContent, HoverCardTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, HoverCard({
		openDelay: 100,
		closeDelay: 100
	}, HoverCardTrigger({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Hover Me")), HoverCardContent(el("div", {
		class: "flex flex-col gap-1"
	}, el("h4", {
		class: "leading-none font-medium"
	}, "Hover Card"), el("p", {
		class: "text-muted-foreground"
	}, "A basic hover card that appears when you hover over the trigger.")))));
}
