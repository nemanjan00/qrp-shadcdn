// Ported from ReUI's c-radio-group-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldLabel, RadioGroup, RadioGroupItem, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { HelpCircle as LucideHelpCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return TooltipProvider(RadioGroup({
		defaultValue: "public",
		class: "w-full max-w-xs"
	}, Field({
		orientation: "horizontal"
	}, RadioGroupItem({
		value: "public",
		id: "vis-public"
	}), el("div", {
		class: "flex items-center gap-1.5"
	}, FieldLabel({
		for: "vis-public"
	}, "Public"), Tooltip(TooltipTrigger({
		asChild: false,
		class: "text-muted-foreground"
	}, el("span", {}, lucideIcon("help-circle", LucideHelpCircle, {
		"aria-hidden": "true",
		class: "size-3.5"
	}))), TooltipContent({
		side: "right"
	}, "Anyone on the internet can see this.")))), Field({
		orientation: "horizontal"
	}, RadioGroupItem({
		value: "private",
		id: "vis-private"
	}), el("div", {
		class: "flex items-center gap-1.5"
	}, FieldLabel({
		for: "vis-private"
	}, "Private"), Tooltip(TooltipTrigger({
		asChild: false,
		class: "text-muted-foreground"
	}, lucideIcon("help-circle", LucideHelpCircle, {
		"aria-hidden": "true",
		class: "size-3.5"
	})), TooltipContent({
		side: "right"
	}, "Only you and collaborators can access this."))))));
}
