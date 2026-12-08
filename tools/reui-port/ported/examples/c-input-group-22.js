// Ported from ReUI's c-input-group-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { ShieldCheck as LucideShieldCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, InputGroup({
		class: "gap-0"
	}, InputGroupAddon(Popover(PopoverTrigger({
		// The stock trigger keeps its child's data-slot; Radix's asChild merge gives it the trigger's.
		"data-slot": "popover-trigger"
	}, InputGroupButton({
		variant: "ghost",
		size: "icon-xs",
		class: "cursor-help"
	}, lucideIcon("shield-check", LucideShieldCheck, {
		class: "text-emerald-500"
	}))), PopoverContent({
		align: "start",
		class: "w-72"
	}, PopoverHeader(PopoverTitle("Secure Connection"), PopoverDescription("Your data is encrypted end-to-end using industry-standard protocols."))))), InputGroupInput({
		defaultValue: "https://reui.com",
		class: "pl-0.5!",
		readonly: true
	})));
}
