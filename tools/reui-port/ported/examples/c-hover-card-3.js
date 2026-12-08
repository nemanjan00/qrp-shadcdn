// Ported from ReUI's c-hover-card-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, HoverCard, HoverCardContent, HoverCardTrigger } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, HoverCard({
		openDelay: 100,
		closeDelay: 100
	}, HoverCardTrigger({
		asChild: true
	}, el("div", {
		class: "flex cursor-pointer items-center gap-2"
	}, Avatar({
		class: "size-8"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&dpr=2&q=80",
		alt: "Elena Soroka"
	}), AvatarFallback("ES")), el("div", {}, el("p", {
		class: "text-sm font-medium hover:underline"
	}, "Elena Soroka"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "@e.soroka")))), HoverCardContent({
		class: "w-64"
	}, el("div", {
		class: "flex gap-2"
	}, Avatar({
		class: "size-10 shrink-0"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=96&h=96&dpr=2&q=80",
		alt: "Elena Soroka"
	}), AvatarFallback("ES")), el("div", {
		class: "space-y-1"
	}, el("div", {}, el("p", {
		class: "text-sm font-medium hover:underline"
	}, "Elena Soroka"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "@e.soroka")), el("p", {
		class: "text-foreground"
	}, "Lead Product Designer at Vibe."), el("div", {
		class: "flex items-center gap-1"
	}, lucideIcon("calendar", LucideCalendar, {
		class: "size-3.5 opacity-60"
	}), el("span", {
		class: "text-muted-foreground text-xs leading-none"
	}, "Joined December 2023")))))));
}
