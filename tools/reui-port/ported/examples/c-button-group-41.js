// Ported from ReUI's c-button-group-41 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Brain as LucideBrain, FlaskConical as LucideFlaskConical, Zap as LucideZap } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const models = [{
	id: "gpt4o",
	label: "GPT-4o",
	badge: "Fast",
	badgeVariant: "success-light",
	tooltip: "128k context, fastest response",
	icon: lucideIcon("zap", LucideZap, {
		"aria-hidden": "true"
	})
}, {
	id: "claude",
	label: "Claude",
	badge: "Pro",
	badgeVariant: "info-light",
	tooltip: "200k context, best for analysis",
	icon: lucideIcon("brain", LucideBrain, {
		"aria-hidden": "true"
	})
}, {
	id: "gemini",
	label: "Gemini",
	badge: "Preview",
	badgeVariant: "warning-light",
	tooltip: "1M context, experimental",
	icon: lucideIcon("flask-conical", LucideFlaskConical, {
		"aria-hidden": "true"
	})
}];
export default function Pattern() {
	const s = state({
		active: "claude"
	});
	return ButtonGroup(TooltipProvider(models.map(model => Tooltip(TooltipTrigger({
		"data-slot": "tooltip-trigger"
	}, Button({
		variant: "outline",
		class: () => cn(s.active === model.id ? "bg-muted" : ""),
		onclick: () => s.active = model.id
	}, model.icon, model.label, Badge({
		variant: model.badgeVariant,
		size: "xs"
	}, model.badge))), TooltipContent(model.tooltip)))));
}
