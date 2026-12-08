// Ported from ReUI's c-button-group-34 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { Bot as LucideBot, ChevronDown as LucideChevronDown, Route as LucideRoute, Waypoints as LucideWaypoints } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const items = [{
	id: "Routes",
	label: "Routes",
	icon: lucideIcon("route", LucideRoute, {
		"aria-hidden": "true",
		class: "size-3.5 opacity-60"
	})
}, {
	id: "Paths",
	label: "Paths",
	icon: lucideIcon("waypoints", LucideWaypoints, {
		"aria-hidden": "true",
		class: "size-3.5 opacity-60"
	})
}, {
	id: "Bot Name",
	label: "Bot Name",
	icon: lucideIcon("bot", LucideBot, {
		"aria-hidden": "true",
		class: "size-3.5 opacity-60"
	})
}];
export default function Pattern() {
	const s = state({
		active: "Paths"
	});
	return ButtonGroup(items.map(item => Button({
		variant: "outline",
		class: () => cn(s.active === item.id ? "bg-muted" : ""),
		onclick: () => s.active = item.id
	}, item.icon, item.label)), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "min-w-40"
	}, DropdownMenuItem("Filter by Group"), DropdownMenuItem("Sort by Name"), DropdownMenuItem("Export Data"))));
}
