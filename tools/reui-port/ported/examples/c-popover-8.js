// Ported from ReUI's c-popover-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { ExternalLink as LucideExternalLink } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "sm"
	}, "Preview Media")), PopoverContent({
		class: "w-[320px] gap-0 overflow-hidden p-0",
		align: "end"
	}, el("div", {
		class: "bg-muted aspect-video w-full overflow-hidden"
	}, el("img", {
		src: "https://picsum.photos/1000/800?grayscale&random=10",
		alt: "Website Template Preview",
		width: 320,
		height: 180,
		class: "h-full w-full object-cover transition-transform duration-500 hover:scale-105"
	})), el("div", {
		class: "space-y-3 p-2"
	}, el("div", {
		class: "space-y-1 pt-1"
	}, el("h4", {
		class: "text-sm leading-none font-semibold"
	}, "Portfolio Pro"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "Premium photography template with dark mode.")), el("div", {
		class: "grid grid-cols-2 items-center gap-2"
	}, Button({
		size: "sm",
		class: "flex-1"
	}, "Install Template"), Button({
		size: "sm",
		variant: "outline",
		"aria-label": "View demo in new tab"
	}, "Learn more", lucideIcon("external-link", LucideExternalLink, {})))))));
}
