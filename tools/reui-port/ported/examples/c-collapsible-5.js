// Ported from ReUI's c-collapsible-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardHeader, CardTitle, Collapsible, CollapsibleContent, CollapsibleTrigger, Field, FieldGroup, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@nemanjan00/qrp-shadcdn";
import { Settings2 as LucideSettings2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		isOpen: false
	});
	return el("div", {
		class: "h-54 w-full max-w-xs"
	}, Card({
		size: "sm"
	}, CardHeader(CardTitle("Unit Pricing")), CardContent(Collapsible({
		open: () => s.isOpen,
		onOpenChange: value => {
			s.isOpen = value;
		},
		class: "flex flex-col"
	}, el("div", {
		class: "flex items-end gap-2"
	}, Field({
		class: "flex-1"
	}, FieldLabel({
		class: "sr-only"
	}, "Base Price"), InputGroup(InputGroupInput({
		type: "number",
		placeholder: "0.00",
		defaultValue: "19.00"
	}), InputGroupAddon({
		align: "inline-end"
	}, InputGroupText("$")))), CollapsibleTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		size: "icon",
		class: "shrink-0"
	}, lucideIcon("settings-2", LucideSettings2, {
		"aria-hidden": "true",
		class: "size-3.5"
	})))), CollapsibleContent({
		class: "data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down -mx-1 -mb-1 overflow-hidden px-1 pb-1 motion-reduce:animate-none"
	}, FieldGroup({
		class: "gap-2 pt-3"
	}, Field(FieldLabel("Tax Rate (%)"), InputGroup(InputGroupInput({
		type: "number",
		placeholder: "0",
		defaultValue: "15"
	}), InputGroupAddon({
		align: "inline-end"
	}, InputGroupText("%")))), Field(FieldLabel("Discount (%)"), InputGroup(InputGroupInput({
		type: "number",
		placeholder: "0",
		defaultValue: "0"
	}), InputGroupAddon({
		align: "inline-end"
	}, InputGroupText("%"))))))))));
}
