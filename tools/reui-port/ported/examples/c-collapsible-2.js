// Ported from ReUI's c-collapsible-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Card, Checkbox, Collapsible, CollapsibleContent, CollapsibleTrigger, Field, FieldGroup, FieldLabel, FieldTitle } from "@nemanjan00/qrp-shadcdn";
import { ChevronRight as LucideChevronRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const settings = [{
	id: "push",
	label: "Push notifications",
	defaultChecked: true
}, {
	id: "email",
	label: "Email notifications",
	defaultChecked: false
}, {
	id: "sms",
	label: "SMS notifications",
	defaultChecked: false
}];
export default function Pattern() {
	return el("div", {
		class: "h-40 w-full max-w-xs"
	}, Collapsible({
		class: "flex flex-col gap-2",
		defaultOpen: true
	}, CollapsibleTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		class: "bg-background! w-full justify-start"
	}, lucideIcon("chevron-right", LucideChevronRight, {
		"aria-hidden": "true",
		class: "size-4 group-aria-expanded/button:rotate-90"
	}), el("span", {
		class: "sr-only"
	}, "Toggle notification settings"), "Notification settings")), CollapsibleContent(Card({
		class: "p-0"
	}, FieldGroup({
		class: "gap-0 divide-y"
	}, settings.map(item => Field(FieldLabel({
		class: "px-3 py-2"
	}, Checkbox({
		defaultChecked: item.defaultChecked
	}), FieldTitle(item.label)))))))));
}
