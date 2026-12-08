// Ported from ReUI's c-collapsible-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardAction, CardContent, CardHeader, CardTitle, Collapsible, CollapsibleContent, CollapsibleTrigger, Progress } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "h-72 w-full max-w-xs"
	}, Collapsible({
		class: "relative"
	}, Card(CardHeader({
		class: "flex items-center justify-between"
	}, CardTitle({
		class: "text-sm"
	}, "3 days remaining in cycle"), CardAction(Button({
		variant: "outline",
		size: "sm"
	}, "Billing"))), CardContent(el("div", {
		class: "bg-muted/60 border-border rounded-lg space-y-2 border p-3"
	}, el("div", {
		class: "flex justify-between text-sm font-medium"
	}, el("span", {}, "$18.08 / $20"), el("span", {}, "$200")), Progress({
		value: 90,
		class: "bg-primary/20 h-1.5"
	})), CollapsibleContent({
		class: "data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down overflow-hidden motion-reduce:animate-none"
	}, el("div", {
		class: "flex flex-col gap-2.5 pt-6"
	}, [{
		label: "Requests",
		value: "$210.84"
	}, {
		label: "Active CPU",
		value: "$21.95"
	}, {
		label: "Events",
		value: "$21.20"
	}, {
		label: "Storage Usage",
		value: "$20.45"
	}].map(item => el("div", {
		class: "flex justify-between text-xs"
	}, el("span", {
		class: "text-muted-foreground font-medium"
	}, item.label), el("span", {
		class: "font-medium"
	}, item.value))))))), el("div", {
		class: "absolute -bottom-3.5 left-1/2 -translate-x-1/2"
	}, CollapsibleTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		size: "icon-sm",
		class: "bg-background! rounded-full shadow-sm"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true",
		class: "size-3.5 transition-transform in-aria-expanded:rotate-180"
	}), el("span", {
		class: "sr-only"
	}, "Toggle details"))))));
}
