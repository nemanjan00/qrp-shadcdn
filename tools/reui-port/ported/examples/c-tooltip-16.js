// Ported from ReUI's c-tooltip-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Bell as LucideBell } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "ghost",
		size: "icon",
		"aria-label": "Notifications"
	}, el("div", {
		class: "relative"
	}, lucideIcon("bell", LucideBell, {}), el("span", {
		class: "bg-destructive absolute -top-1 -right-1 block size-2 rounded-full"
	})))), TooltipContent(el("div", {
		class: "flex flex-col gap-1.5"
	}, el("p", {
		class: "text-sm font-medium"
	}, "3 new notifications"), el("a", {
		href: "#",
		class: "text-xs font-medium underline underline-offset-2"
	}, "View all →"))))));
}
