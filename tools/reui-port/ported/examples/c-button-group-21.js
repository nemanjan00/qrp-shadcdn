// Ported from ReUI's c-button-group-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, InputGroup, InputGroupAddon, InputGroupInput } from "@nemanjan00/qrp-shadcdn";
import { File as LucideFile, Plus as LucidePlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup({
		class: "max-w-xs"
	}, InputGroup(InputGroupAddon(lucideIcon("file", LucideFile, {
		"aria-hidden": "true"
	})), InputGroupInput({
		placeholder: "Enter file name..."
	})), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Filter"
	}, lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-40"
	}, DropdownMenuItem("New File"), DropdownMenuItem("New Folder"), DropdownMenuItem("New Workspace"))));
}
