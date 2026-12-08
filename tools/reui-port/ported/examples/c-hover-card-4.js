// Ported from ReUI's c-hover-card-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, HoverCard, HoverCardContent, HoverCardTrigger } from "@nemanjan00/qrp-shadcdn";
import { Zap as LucideZap } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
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
	}, "Instant Deployment")), HoverCardContent({
		class: "w-80 p-3"
	}, el("div", {
		class: "flex gap-2"
	}, lucideIcon("zap", LucideZap, {
		"aria-hidden": "true",
		class: "mt-0.5 size-4 shrink-0 text-amber-500"
	}), el("div", {
		class: "space-y-1"
	}, el("p", {
		class: "font-medium"
	}, "Zero Latency Edge"), el("p", {
		class: "text-muted-foreground leading-relaxed"
	}, "Deploy your applications across our global edge network in seconds."))))));
}
