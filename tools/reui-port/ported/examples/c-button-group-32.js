// Ported from ReUI's c-button-group-32 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown, LayoutGrid as LucideLayoutGrid, List as LucideList, ListFilter as LucideListFilter, Plus as LucidePlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		view: "list"
	});
	return el("div", {
		class: "flex items-center gap-2"
	}, DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Sort"
	}, lucideIcon("list-filter", LucideListFilter, {}))), DropdownMenuContent({
		align: "start",
		class: "min-w-40"
	}, DropdownMenuItem("Newest"), DropdownMenuItem("Oldest"), DropdownMenuSeparator(), DropdownMenuItem("Recently Updated"))), ButtonGroup(Button({
		variant: "outline",
		size: "icon",
		class: () => cn(s.view === "grid" && "bg-muted"),
		onclick: () => s.view = "grid",
		"aria-label": "Grid view"
	}, lucideIcon("layout-grid", LucideLayoutGrid, {
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon",
		class: () => cn(s.view === "list" && "bg-muted"),
		onclick: () => s.view = "list",
		"aria-label": "List view"
	}, lucideIcon("list", LucideList, {
		"aria-hidden": "true"
	}))), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button("Add New...", lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true",
		class: "opacity-60"
	}))), DropdownMenuContent({
		align: "end",
		class: "min-w-40"
	}, DropdownMenuItem(lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	}), "Project"), DropdownMenuItem(lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	}), "Domain"), DropdownMenuSeparator(), DropdownMenuItem(lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	}), "Team"))));
}
