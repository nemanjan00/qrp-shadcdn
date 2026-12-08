// Ported from ReUI's c-button-group-45 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, ButtonGroupText, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { Code2 as LucideCode2, Globe as LucideGlobe, TestTube2 as LucideTestTube2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const environments = [{
	id: "development",
	label: "Dev",
	tooltip: "Local development environment",
	icon: lucideIcon("code-2", LucideCode2, {
		"aria-hidden": "true"
	})
}, {
	id: "staging",
	label: "Staging",
	tooltip: "Pre-production mirror",
	icon: lucideIcon("test-tube-2", LucideTestTube2, {
		"aria-hidden": "true"
	})
}, {
	id: "production",
	label: "Production",
	tooltip: "Live environment — affects real users",
	icon: lucideIcon("globe", LucideGlobe, {
		"aria-hidden": "true"
	})
}];
export default function Pattern() {
	const s = state({
		active: "development"
	});
	return ButtonGroup(TooltipProvider(environments.map(env => Tooltip(TooltipTrigger({
		"data-slot": "tooltip-trigger"
	}, Button({
		variant: "outline",
		class: () => cn(s.active === env.id ? "bg-muted" : ""),
		onclick: () => s.active = env.id
	}, env.icon, env.label)), TooltipContent(env.tooltip))), () => s.active === "production" ? ButtonGroupText({
		class: "bg-transparent"
	}, el("div", {
		class: "bg-success size-1.5 rounded-full"
	}), el("span", {}, "Live")) : null));
}
