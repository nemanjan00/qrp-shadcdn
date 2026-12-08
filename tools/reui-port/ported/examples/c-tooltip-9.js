// Ported from ReUI's c-tooltip-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { AlertTriangle as LucideAlertTriangle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Warning"
	}, lucideIcon("alert-triangle", LucideAlertTriangle, {}))), TooltipContent(el("div", {
		class: "flex items-center gap-2 text-sm"
	}, lucideIcon("alert-triangle", LucideAlertTriangle, {
		class: "size-4 shrink-0"
	}), "This action cannot be undone")))));
}
