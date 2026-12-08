// Ported from ReUI's c-hover-card-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, HoverCard, HoverCardContent, HoverCardTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ArrowLeft as LucideArrowLeft, ArrowRight as LucideArrowRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const releases = [{
	version: "v3.2.0",
	date: "Feb 5, 2026",
	tag: "Latest",
	tagVariant: "success",
	description: "Added real-time collaboration cursors, improved markdown editor performance, and fixed PDF export layout issues."
}, {
	version: "v3.1.4",
	date: "Jan 22, 2026",
	tag: "Patch",
	tagVariant: "destructive",
	description: "Resolved a memory leak in the dashboard widgets, patched a security vulnerability in file uploads."
}, {
	version: "v3.1.0",
	date: "Jan 10, 2026",
	tag: "Minor",
	tagVariant: "info",
	description: "Introduced API rate limiting dashboard, added webhook retry configuration, and new audit log filters."
}, {
	version: "v3.0.0",
	date: "Dec 15, 2025",
	tag: "Major",
	tagVariant: "warning",
	description: "Complete UI redesign with new component library, migrated to edge runtime, and added multi-tenant workspace support."
}];
export default function Pattern() {
	const s = state({
		current: 0
	});
	const handleNext = () => {
		if (s.current < releases.length - 1) {
			s.current = s.current + 1;
		}
	};
	const handlePrev = () => {
		if (s.current > 0) {
			s.current = s.current - 1;
		}
	};
	const isFirst = () => s.current === 0;
	const isLast = () => s.current === releases.length - 1;
	const release = () => releases[s.current];
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, HoverCard({
		openDelay: 100,
		closeDelay: 200
	}, HoverCardTrigger({
		class: "text-primary cursor-default text-sm font-medium underline decoration-dashed decoration-1 underline-offset-4"
	}, "What's new?"), HoverCardContent({
		class: "w-72 space-y-1 px-3 pt-3 pb-2"
	}, el("div", {
		class: "flex items-center justify-between"
	}, el("div", {
		class: "flex items-center gap-2"
	}, el("span", {
		class: "font-semibold"
	}, () => release().version), Badge({
		variant: () => release().tagVariant,
		size: "xs"
	}, () => release().tag)), el("span", {
		class: "text-muted-foreground"
	}, () => release().date)), el("p", {
		class: "text-muted-foreground leading-relaxed"
	}, () => release().description), el("div", {
		class: "flex items-center justify-between"
	}, el("div", {
		class: "flex gap-1"
	}, releases.map((_, i) => el("span", {
		class: () => `size-1.5 rounded-full transition-colors ${i === s.current ? "bg-primary" : "bg-muted-foreground/30"}`
	}))), el("div", {
		class: "flex gap-0.5"
	}, Button({
		"aria-label": "Previous release",
		class: "size-6",
		disabled: isFirst,
		onclick: handlePrev,
		size: "icon",
		variant: "ghost"
	}, lucideIcon("arrow-left", LucideArrowLeft, {
		class: "size-3.5",
		"aria-hidden": "true"
	})), Button({
		"aria-label": "Next release",
		class: "size-6",
		disabled: isLast,
		onclick: handleNext,
		size: "icon",
		variant: "ghost"
	}, lucideIcon("arrow-right", LucideArrowRight, {
		class: "size-3.5",
		"aria-hidden": "true"
	})))))));
}
