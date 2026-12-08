// Ported from ReUI's c-hover-card-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, HoverCard, HoverCardContent, HoverCardTrigger } from "@nemanjan00/qrp-shadcdn";
const sides = ["top", "right", "bottom", "left"];
export default function Pattern() {
	return el("div", {
		class: "grid grid-cols-2 gap-2"
	}, sides.map(side => HoverCard({
		openDelay: 100,
		closeDelay: 100
	}, HoverCardTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		class: "flex-1 capitalize"
	}, side.replace("-", " "))), HoverCardContent({
		side: side
	}, el("div", {
		class: "flex flex-col gap-1"
	}, el("h4", {
		class: "font-medium"
	}, "Hover Card"), el("p", {
		class: "text-muted-foreground"
	}, "This hover card appears on the ", side.replace("-", " "), " side of the trigger."))))));
}
