// Ported from ReUI's c-tooltip-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { BadgeCheck as LucideBadgeCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(el("p", {
		class: "text-sm"
	}, "Verified domain", " ", Tooltip(TooltipTrigger({
		asChild: false,
		class: "text-muted-foreground align-middle"
	}, lucideIcon("badge-check", LucideBadgeCheck, {
		class: "size-4 text-emerald-600",
		"aria-hidden": "true"
	})), TooltipContent(el("div", {
		class: "flex items-center gap-2"
	}, Badge({
		variant: "success",
		size: "sm"
	}, "Verified"), el("p", {}, "Domain ownership has been confirmed.")))))));
}
