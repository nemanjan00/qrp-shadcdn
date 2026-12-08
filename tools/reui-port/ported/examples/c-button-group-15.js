// Ported from ReUI's c-button-group-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Bell as LucideBell, ChevronDown as LucideChevronDown, Eye as LucideEye, Flag as LucideFlag, GitFork as LucideGitFork, ListPlus as LucideListPlus, Share2 as LucideShare2, Star as LucideStar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline"
	}, lucideIcon("star", LucideStar, {
		"aria-hidden": "true"
	}), el("span", {}, "Star"), Badge({
		variant: "secondary"
	}, "2.4k")), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}), el("span", {
		class: "sr-only"
	}, "Toggle dropdown"))), DropdownMenuContent({
		align: "end",
		class: "min-w-40"
	}, DropdownMenuItem(lucideIcon("eye", LucideEye, {
		"aria-hidden": "true"
	}), "Watch"), DropdownMenuItem(lucideIcon("git-fork", LucideGitFork, {
		"aria-hidden": "true"
	}), "Fork"), DropdownMenuItem(lucideIcon("list-plus", LucideListPlus, {
		"aria-hidden": "true"
	}), "Add to list"), DropdownMenuSeparator(), DropdownMenuItem(lucideIcon("share-2", LucideShare2, {
		"aria-hidden": "true"
	}), "Share"), DropdownMenuItem(lucideIcon("bell", LucideBell, {
		"aria-hidden": "true"
	}), "Notifications"), DropdownMenuSeparator(), DropdownMenuItem(lucideIcon("flag", LucideFlag, {
		"aria-hidden": "true"
	}), "Report"))));
}
