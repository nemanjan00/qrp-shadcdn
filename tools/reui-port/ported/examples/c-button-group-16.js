// Ported from ReUI's c-button-group-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Input } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown, ListFilter as LucideListFilter, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup({
		class: "max-w-xs"
	}, DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		"aria-label": "Filter"
	}, lucideIcon("list-filter", LucideListFilter, {
		"aria-hidden": "true"
	}), "Filter", lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "start",
		class: "w-40"
	}, DropdownMenuItem("All Records"), DropdownMenuItem("Recent"), DropdownMenuItem("Archived"))), Input({
		placeholder: "Filter records..."
	}), Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("x", LucideX, {
		"aria-hidden": "true"
	})));
}
