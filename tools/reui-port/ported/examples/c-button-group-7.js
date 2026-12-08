// Ported from ReUI's c-button-group-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ButtonGroup, ButtonGroupText, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Check as LucideCheck, ChevronDown as LucideChevronDown, ExternalLink as LucideExternalLink, GitBranch as LucideGitBranch, GitMerge as LucideGitMerge, RefreshCw as LucideRefreshCw } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup(DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		class: "gap-2"
	}, lucideIcon("git-merge", LucideGitMerge, {
		"aria-hidden": "true"
	}), el("span", {}, "main"), lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true",
		class: "size-3.5 opacity-60"
	}))), DropdownMenuContent({
		align: "start",
		class: "w-48"
	}, DropdownMenuGroup(DropdownMenuLabel("Switch Branch"), DropdownMenuItem(lucideIcon("git-branch", LucideGitBranch, {
		"aria-hidden": "true"
	}), el("span", {}, "main"), lucideIcon("check", LucideCheck, {
		"aria-hidden": "true",
		class: "text-primary ml-auto size-3.5"
	})), DropdownMenuItem(lucideIcon("git-branch", LucideGitBranch, {
		"aria-hidden": "true"
	}), el("span", {}, "develop")), DropdownMenuItem(lucideIcon("git-branch", LucideGitBranch, {
		"aria-hidden": "true"
	}), el("span", {}, "feature/auth"))))), ButtonGroupText({
		class: "bg-transparent"
	}, el("div", {
		class: "size-1.5 animate-pulse rounded-full bg-green-600"
	}), el("span", {}, "Production")), Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("refresh-cw", LucideRefreshCw, {
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("external-link", LucideExternalLink, {
		"aria-hidden": "true"
	})));
}
