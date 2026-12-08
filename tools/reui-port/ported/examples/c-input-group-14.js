// Ported from ReUI's c-input-group-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Info as LucideInfo } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Field({
		class: "w-full max-w-xs"
	}, InputGroup(InputGroupInput({
		type: "number",
		defaultValue: "5000"
	}), InputGroupAddon({
		align: "inline-end"
	}, TooltipProvider(Tooltip(TooltipTrigger({
		// The stock trigger keeps its child's data-slot; Radix's asChild merge gives it the trigger's.
		"data-slot": "tooltip-trigger"
	}, InputGroupButton({
		variant: "ghost",
		size: "icon-xs"
	}, lucideIcon("info", LucideInfo, {}))), TooltipContent("Monthly request limit"))))));
}
