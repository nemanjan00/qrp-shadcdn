// Ported from ReUI's c-checkbox-20 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Checkbox, Field, FieldLabel, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { HelpCircle as LucideHelpCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Field({
		orientation: "horizontal",
		class: "w-auto"
	}, Checkbox({
		id: "tooltip-checkbox"
	}), el("div", {
		class: "flex items-center gap-1.5"
	}, FieldLabel({
		for: "tooltip-checkbox"
	}, "Enable advanced analytics"), TooltipProvider(Tooltip(TooltipTrigger({
		asChild: false,
		class: "text-muted-foreground"
	}, lucideIcon("help-circle", LucideHelpCircle, {
		"aria-hidden": "true",
		class: "size-3.5"
	})), TooltipContent({
		side: "right"
	}, "Advanced analytics provides deeper insights into user behavior and system performance.")))));
}
