// Ported from ReUI's c-button-group-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline"
	}, "Update"), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-36"
	}, DropdownMenuItem("Production"), DropdownMenuItem("Staging"), DropdownMenuItem("Development"))));
}
