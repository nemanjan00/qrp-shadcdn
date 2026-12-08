// Ported from ReUI's c-button-group-57 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown, MessageSquare as LucideMessageSquare, ShieldCheck as LucideShieldCheck, Zap as LucideZap } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const modes = [{
	id: "assist",
	label: "Assist",
	icon: lucideIcon("message-square", LucideMessageSquare, {
		class: "size-3.5 opacity-60",
		"aria-hidden": "true"
	})
}, {
	id: "review",
	label: "Review",
	icon: lucideIcon("shield-check", LucideShieldCheck, {
		class: "size-3.5 opacity-60",
		"aria-hidden": "true"
	})
}, {
	id: "auto",
	label: "Auto",
	icon: lucideIcon("zap", LucideZap, {
		class: "size-3.5 opacity-60",
		"aria-hidden": "true"
	})
}];
const limits = ["2k credits", "10k credits", "Unlimited"];
export default function Pattern() {
	const s = state({
		active: "review",
		limit: limits[1]
	});
	return ButtonGroup(modes.map(mode => Button({
		variant: "outline",
		size: "sm",
		class: () => cn(s.active === mode.id && "bg-muted"),
		onclick: () => s.active = mode.id
	}, mode.icon, mode.label)), ButtonGroupSeparator(), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "sm",
		class: "gap-1.5 text-xs",
		"aria-label": "Select credit cap"
	}, () => s.limit, lucideIcon("chevron-down", LucideChevronDown, {
		class: "size-3 opacity-60",
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-32"
	}, DropdownMenuGroup(limits.map(item => DropdownMenuItem({
		onclick: () => s.limit = item
	}, item))))));
}
