// Ported from ReUI's c-input-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldDescription, FieldLabel, Input, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { HelpCircle as LucideHelpCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, el("div", {
		class: "flex items-center gap-2"
	}, FieldLabel({
		for: "username"
	}, "Username"), TooltipProvider(Tooltip(TooltipTrigger({
		asChild: false,
		class: "inline-flex items-center"
	}, lucideIcon("help-circle", LucideHelpCircle, {
		class: "text-muted-foreground size-3.5"
	})), TooltipContent("Your unique identifier on the platform.")))), Input({
		id: "username",
		placeholder: "johndoe"
	}), FieldDescription("Your unique identifier on the platform."));
}
