// Ported from ReUI's c-hover-card-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, HoverCard, HoverCardContent, HoverCardTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Dialog(DialogTrigger({
		asChild: true,
		"data-slot": "dialog-trigger"
	}, Button({
		variant: "outline"
	}, "Open Dialog")), DialogContent(DialogHeader(DialogTitle("Hover Card Example"), DialogDescription("Hover over the button below to see the hover card.")), HoverCard({
		openDelay: 100,
		closeDelay: 100
	}, HoverCardTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		class: "w-fit"
	}, "Hover me")), HoverCardContent(el("div", {
		class: "flex flex-col gap-1"
	}, el("h4", {
		class: "font-medium"
	}, "Hover Card"), el("p", {
		class: "text-muted-foreground"
	}, "This hover card appears inside a dialog. Hover over the button to see it.")))))));
}
