// Ported from ReUI's c-button-group-18 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown, Play as LucidePlay } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup({
		class: "**:data-[slot=button]:border-r-0"
	}, Button(lucideIcon("play", LucidePlay, {
		"aria-hidden": "true",
		class: "fill-current"
	}), el("span", {}, "Execute")), ButtonGroupSeparator({
		class: "bg-primary/72"
	}), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		size: "icon",
		class: "border-primary-foreground/20 rounded-l-none border-l"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-40"
	}, DropdownMenuItem("Commit & Push"), DropdownMenuItem("Commit & Sync"), DropdownMenuItem("Amend Last Commit"))));
}
