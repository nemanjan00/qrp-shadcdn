// Ported from ReUI's c-tooltip-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ArrowRight as LucideArrowRight, Lock as LucideLock } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Pro feature"
	}, lucideIcon("lock", LucideLock, {}))), TooltipContent({
		class: "max-w-64 p-3"
	}, el("div", {
		class: "flex flex-col gap-1.5"
	}, el("div", {
		class: "flex items-center gap-2"
	}, el("span", {
		class: "text-sm font-semibold"
	}, "Advanced Analytics"), Badge({
		variant: "success",
		size: "sm"
	}, "Pro")), el("p", {
		class: "text-xs opacity-80"
	}, "Unlock detailed insights, custom reports, and real-time dashboards."), Button({
		size: "sm",
		class: "border-border/40 border"
	}, "Upgrade to Pro", lucideIcon("arrow-right", LucideArrowRight, {})))))));
}
