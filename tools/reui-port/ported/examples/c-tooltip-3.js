// Ported from ReUI's c-tooltip-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Info as LucideInfo } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "ghost",
		size: "icon",
		"aria-label": "More information"
	}, lucideIcon("info", LucideInfo, {}))), TooltipContent(el("p", {
		class: "text-center text-sm"
	}, "Additional information and help context.")))));
}
