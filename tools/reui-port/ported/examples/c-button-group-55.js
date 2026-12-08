// Ported from ReUI's c-button-group-55 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ButtonGroup, ButtonGroupSeparator, ButtonGroupText, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar, Check as LucideCheck, ChevronDown as LucideChevronDown, CreditCard as LucideCreditCard, FileText as LucideFileText, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex flex-wrap items-center gap-2"
	}, ButtonGroup(ButtonGroupText({
		class: "border-input bg-muted/40 text-muted-foreground gap-1.5 border px-2.5 text-xs"
	}, lucideIcon("credit-card", LucideCreditCard, {
		class: "size-3.5 opacity-60",
		"aria-hidden": "true"
	}), el("span", {
		class: "text-foreground font-medium tabular-nums"
	}, "USD 12,480")), Button({
		variant: "outline",
		size: "sm"
	}, "Hold")), ButtonGroup({
		class: "**:data-[slot=button]:border-r-0"
	}, Button({
		size: "sm"
	}, lucideIcon("check", LucideCheck, {
		"aria-hidden": "true"
	}), "Release"), ButtonGroupSeparator({
		class: "bg-primary/72"
	}), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		size: "icon-sm",
		class: "border-primary-foreground/20 rounded-l-none border-l",
		"aria-label": "More payout actions"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		sideOffset: 8,
		class: "w-44"
	}, DropdownMenuGroup(DropdownMenuItem(lucideIcon("calendar", LucideCalendar, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "Schedule for Friday"), DropdownMenuItem(lucideIcon("credit-card", LucideCreditCard, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "Change destination"), DropdownMenuItem(lucideIcon("file-text", LucideFileText, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "Export receipt"), DropdownMenuSeparator(), DropdownMenuItem({
		variant: "destructive"
	}, lucideIcon("x", LucideX, {
		"aria-hidden": "true"
	}), "Cancel payout"))))));
}
