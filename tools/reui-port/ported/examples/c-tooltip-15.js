// Ported from ReUI's c-tooltip-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Tag as LucideTag } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({
		asChild: false,
		class: "text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
	}, el("div", {
		class: "flex items-center gap-1.5 text-sm"
	}, lucideIcon("tag", LucideTag, {
		class: "size-3.5",
		"aria-hidden": "true"
	}), "3 labels")), TooltipContent({
		class: "p-3"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, el("span", {
		class: "font-medium"
	}, "Labels"), el("div", {
		class: "flex items-center gap-1.5"
	}, Badge({
		variant: "destructive",
		size: "xs"
	}, "Bug"), Badge({
		variant: "info",
		size: "xs"
	}, "Frontend"), Badge({
		variant: "warning",
		size: "xs"
	}, "High Priority")))))));
}
