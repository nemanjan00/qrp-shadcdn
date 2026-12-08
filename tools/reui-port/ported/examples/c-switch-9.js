// Ported from ReUI's c-switch-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldLabel, Switch, Tooltip, TooltipContent, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { HelpCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Field({
		orientation: "horizontal"
	}, Switch({
		id: "sw-tooltip"
	}), el("div", {
		class: "flex items-center gap-1.5"
	}, FieldLabel({
		for: "sw-tooltip"
	}, "Two-factor authentication"), Tooltip(TooltipTrigger({
		class: "text-muted-foreground"
	},
	// A one-item array: a lone element child would be adopted as the trigger
	// (asChild); Radix's TooltipTrigger wraps the icon in its own <button>.
	[lucideIcon("help-circle", HelpCircle, {
		"aria-hidden": "true",
		class: "size-3.5"
	})]), TooltipContent({
		side: "right"
	}, "Adds an extra layer of security by requiring a verification code on login.")))));
}
