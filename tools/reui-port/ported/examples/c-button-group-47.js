// Ported from ReUI's c-button-group-47 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Check as LucideCheck, CheckCircle as LucideCheckCircle, ChevronDown as LucideChevronDown, MessageSquare as LucideMessageSquare, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const icons = {
	check: lucideIcon("check", LucideCheck, {
		"aria-hidden": "true"
	}),
	chevronDown: lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}),
	checkCircle: lucideIcon("check-circle", LucideCheckCircle, {
		"aria-hidden": "true"
	}),
	messageSquare: lucideIcon("message-square", LucideMessageSquare, {
		"aria-hidden": "true"
	}),
	x: lucideIcon("x", LucideX, {
		"aria-hidden": "true"
	})
};
export default function Pattern() {
	return ButtonGroup({
		class: "**:data-[slot=button]:border-x-0"
	}, Button({
		variant: "default"
	}, icons.check, "Approve"), ButtonGroupSeparator({
		class: "bg-primary-foreground/20"
	}), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "default",
		size: "icon",
		"aria-label": "More approval options"
	}, icons.chevronDown)), DropdownMenuContent({
		align: "end",
		class: "w-52"
	}, DropdownMenuGroup(DropdownMenuItem(icons.checkCircle, "Approve with Conditions"), DropdownMenuItem(icons.messageSquare, "Request Changes"), DropdownMenuItem({
		variant: "destructive"
	}, icons.x, "Reject")))));
}
