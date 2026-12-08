// Ported from ReUI's c-card-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Card, CardContent, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Separator } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ArrowDown as LucideArrowDown, ArrowUp as LucideArrowUp, MoreHorizontal as LucideMoreHorizontal, Pin as LucidePin, Settings as LucideSettings, Share2 as LucideShare2, Trash as LucideTrash, TriangleAlert as LucideTriangleAlert } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const title = "Revenue";
	const value = "$12.4k";
	const delta = 12.5;
	const positive = true;
	const lastMonth = "$11.0k";
	return Card({
		class: "w-full max-w-xs"
	}, CardContent({
		class: "flex flex-col gap-5"
	}, el("div", {
		class: "flex items-center justify-between gap-3"
	}, el("h3", {
		class: "text-muted-foreground text-sm font-medium"
	}, title), DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "icon",
		class: "-me-1.5",
		"aria-label": "More options"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-48"
	}, DropdownMenuGroup(DropdownMenuItem(lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	}), "Settings"), DropdownMenuItem(lucideIcon("triangle-alert", LucideTriangleAlert, {
		"aria-hidden": "true"
	}), "Add Alert"), DropdownMenuItem(lucideIcon("pin", LucidePin, {
		"aria-hidden": "true"
	}), "Pin to Dashboard"), DropdownMenuItem(lucideIcon("share-2", LucideShare2, {
		"aria-hidden": "true"
	}), "Share"), DropdownMenuSeparator(), DropdownMenuItem({
		variant: "destructive"
	}, lucideIcon("trash", LucideTrash, {
		"aria-hidden": "true"
	}), "Remove"))))), el("div", {
		class: "space-y-2.5"
	}, el("div", {
		class: "flex items-center gap-2.5"
	}, el("span", {
		class: "text-foreground text-2xl font-medium tracking-tight tabular-nums"
	}, value), Badge({
		variant: positive ? "success-light" : "destructive-light"
	}, positive ? lucideIcon("arrow-up", LucideArrowUp, {
		"aria-hidden": "true"
	}) : lucideIcon("arrow-down", LucideArrowDown, {
		"aria-hidden": "true"
	}), delta, "%")), Separator(), el("div", {
		class: "text-muted-foreground text-xs"
	}, "Vs last month:", " ", el("span", {
		class: "text-foreground font-medium tabular-nums"
	}, lastMonth)))));
}
