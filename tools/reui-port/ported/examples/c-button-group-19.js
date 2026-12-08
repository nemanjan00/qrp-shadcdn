// Ported from ReUI's c-button-group-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, InputGroup, InputGroupAddon, InputGroupInput } from "@nemanjan00/qrp-shadcdn";
import { EllipsisVertical as LucideEllipsisVertical, Search as LucideSearch } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup({
		class: "max-w-xs"
	}, InputGroup(InputGroupAddon(lucideIcon("search", LucideSearch, {
		"aria-hidden": "true"
	})), InputGroupInput({
		placeholder: "Filter records..."
	})), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Filter"
	}, lucideIcon("ellipsis-vertical", LucideEllipsisVertical, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-40"
	}, DropdownMenuItem("All Records"), DropdownMenuItem("Recent"), DropdownMenuItem("Archived"))));
}
