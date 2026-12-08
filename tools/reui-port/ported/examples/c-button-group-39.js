// Ported from ReUI's c-button-group-39 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup({
		class: "**:data-[slot=button]:border-x-0"
	}, Button({
		variant: "default"
	}, "Save"), ButtonGroupSeparator({
		class: "bg-primary-foreground/10"
	}), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "default",
		size: "icon",
		"aria-label": "More options"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-40"
	}, DropdownMenuItem("Save and publish"), DropdownMenuItem("Save as draft"), DropdownMenuItem("Save and exit"))));
}
