// Ported from ReUI's c-button-54 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, Kbd, Tooltip, TooltipContent, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Search } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	// Radix's Slot gives the Button the trigger's slot; qrp-shadcdn's asChild
	// keeps the child's own unless it is passed.
	return Tooltip(TooltipTrigger({
		"data-slot": "tooltip-trigger"
	}, Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Search"
	}, lucideIcon("search", Search, {}))), TooltipContent({
		class: "flex items-center gap-3"
	}, "Search", Kbd({
		class: "-mr-1"
	}, "⌘K")));
}
