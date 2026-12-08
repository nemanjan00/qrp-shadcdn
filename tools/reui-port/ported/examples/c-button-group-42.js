// Ported from ReUI's c-button-group-42 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { ShieldAlert as LucideShieldAlert, ShieldCheck as LucideShieldCheck, Target as LucideTarget, TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const orderTypes = [{
	id: "market",
	label: "Market",
	tooltip: "Execute immediately at best available price",
	icon: lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	})
}, {
	id: "limit",
	label: "Limit",
	tooltip: "Execute only at your specified price or better",
	icon: lucideIcon("target", LucideTarget, {
		"aria-hidden": "true"
	})
}, {
	id: "stop",
	label: "Stop",
	tooltip: "Trigger a market order at stop level",
	icon: lucideIcon("shield-alert", LucideShieldAlert, {
		"aria-hidden": "true"
	})
}, {
	id: "stop-limit",
	label: "Stop-Limit",
	tooltip: "Trigger a limit order at stop level",
	icon: lucideIcon("shield-check", LucideShieldCheck, {
		"aria-hidden": "true"
	})
}];
export default function Pattern() {
	const s = state({
		active: "market"
	});
	return ButtonGroup(TooltipProvider(orderTypes.map(type => Tooltip(TooltipTrigger({
		"data-slot": "tooltip-trigger"
	}, Button({
		variant: "outline",
		class: () => cn(s.active === type.id ? "bg-muted" : ""),
		onclick: () => s.active = type.id
	}, type.icon, type.label)), TooltipContent({
		class: "max-w-52 text-center"
	}, type.tooltip)))));
}
