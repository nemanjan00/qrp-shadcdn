// Ported from ReUI's c-tooltip-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Separator, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Bold as LucideBold, Image as LucideImage, Italic as LucideItalic, Underline as LucideUnderline } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(el("div", {
		class: "flex items-center gap-1"
	}, Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "Bold"
	}, lucideIcon("bold", LucideBold, {
		"aria-hidden": "true"
	}))), TooltipContent("Bold")), Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "Italic"
	}, lucideIcon("italic", LucideItalic, {
		"aria-hidden": "true"
	}))), TooltipContent("Italic")), Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "Underline"
	}, lucideIcon("underline", LucideUnderline, {
		"aria-hidden": "true"
	}))), TooltipContent("Underline")), el("div", {
		class: "flex items-center"
	}, Separator({
		orientation: "vertical",
		class: "mx-1 h-5 leading-none"
	})), Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "Image"
	}, lucideIcon("image", LucideImage, {
		"aria-hidden": "true"
	}))), TooltipContent("Insert Image")))));
}
