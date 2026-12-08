// Ported from ReUI's c-tooltip-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ArrowRight as LucideArrowRight, Info as LucideInfo } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Notifications"
	}, el("div", {
		class: "relative"
	}, lucideIcon("info", LucideInfo, {}), Badge({
		variant: "destructive",
		size: "xs",
		class: "absolute -top-3.5 -right-3.5"
	}, "3")))), TooltipContent({
		class: "p-3"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, el("div", {
		class: "flex items-center justify-between gap-2"
	}, el("span", {
		class: "font-medium"
	}, "Notifications"), Badge({
		variant: "destructive",
		size: "xs"
	}, "3 new")), el("div", {
		class: "flex flex-col gap-1 opacity-80"
	}, el("p", {}, "• Sarah commented on your PR"), el("p", {}, "• Build #421 completed"), el("p", {}, "• New team member joined")), el("a", {
		href: "#",
		class: "flex items-center gap-1 font-medium underline underline-offset-2"
	}, "View all", lucideIcon("arrow-right", LucideArrowRight, {
		class: "size-3.5"
	})))))));
}
