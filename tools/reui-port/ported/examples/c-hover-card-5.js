// Ported from ReUI's c-hover-card-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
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
	}, "View Image")), HoverCardContent({
		class: "w-[320px] overflow-hidden p-0"
	}, el("img", {
		src: "https://picsum.photos/1000/800?grayscale&random=1",
		alt: "Card Image",
		class: "aspect-video w-full object-cover"
	}), el("div", {
		class: "space-y-1 p-3"
	}, el("p", {
		class: "font-medium"
	}, "Image Overview"), el("p", {
		class: "text-muted-foreground leading-relaxed"
	}, "Visual overview of generated landing page.")))));
}
