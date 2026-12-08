// Ported from ReUI's c-collapsible-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Collapsible, CollapsibleContent, CollapsibleTrigger } from "@nemanjan00/qrp-shadcdn";
import { Frame, FrameHeader, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { ChevronRight as LucideChevronRight, Clock as LucideClock, MapPin as LucideMapPin, MessageSquare as LucideMessageSquare } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "h-54 w-full max-w-xs"
	}, Frame({
		stacked: true,
		dense: true,
		spacing: "sm",
		class: "w-full"
	}, Collapsible({
		defaultOpen: true
	}, CollapsibleTrigger({
		as: "button",
		class: "flex w-full"
	}, FrameHeader({
		class: "flex grow flex-row items-center justify-between gap-2"
	}, el("div", {
		class: "flex items-center gap-2"
	}, Avatar({
		class: "relative size-5"
	}, AvatarImage({
		src: "https://github.com/shadcn.png",
		alt: "User"
	}), AvatarFallback("JD")), el("span", {
		class: "text-foreground text-sm font-medium"
	}, "@shadcn")), lucideIcon("chevron-right", LucideChevronRight, {
		"aria-hidden": "true",
		class: "text-muted-foreground size-4 transition-transform in-aria-expanded:rotate-90"
	}))), CollapsibleContent(FramePanel(el("div", {
		class: "space-y-2.5"
	}, el("div", {
		class: "flex items-center gap-2"
	}, lucideIcon("message-square", LucideMessageSquare, {
		"aria-hidden": "true",
		class: "text-muted-foreground size-3.5"
	}), el("span", {
		class: "text-muted-foreground text-xs"
	}, "Last activity:"), el("span", {
		class: "text-foreground text-xs font-medium"
	}, "2 hours ago")), el("div", {
		class: "flex items-center gap-2"
	}, lucideIcon("clock", LucideClock, {
		"aria-hidden": "true",
		class: "text-muted-foreground size-3.5"
	}), el("span", {
		class: "text-muted-foreground text-xs"
	}, "Online since:"), el("span", {
		class: "text-foreground text-xs font-medium"
	}, "Today, 9:00 AM")), el("div", {
		class: "flex items-center gap-2"
	}, lucideIcon("map-pin", LucideMapPin, {
		"aria-hidden": "true",
		class: "text-muted-foreground size-3.5"
	}), el("span", {
		class: "text-muted-foreground text-xs"
	}, "Location:"), el("div", {
		class: "flex items-center gap-1.5"
	}, el("span", {
		class: "text-foreground text-xs font-medium"
	}, "Canada"), el("img", {
		src: `https://flagcdn.com/ca.svg`,
		alt: "Canada",
		class: "size-4 shrink-0 rounded-full border object-cover"
	})))))))));
}
