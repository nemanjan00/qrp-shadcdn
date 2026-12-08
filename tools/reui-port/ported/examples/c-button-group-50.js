// Ported from ReUI's c-button-group-50 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { ArrowUpDown as LucideArrowUpDown, Copy as LucideCopy, Download as LucideDownload, Filter as LucideFilter, MoreHorizontal as LucideMoreHorizontal, Settings as LucideSettings, Share2 as LucideShare2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const icons = {
	filter: lucideIcon("filter", LucideFilter, {
		"aria-hidden": "true"
	}),
	sort: lucideIcon("arrow-up-down", LucideArrowUpDown, {
		"aria-hidden": "true"
	}),
	more: lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}),
	copy: lucideIcon("copy", LucideCopy, {
		"aria-hidden": "true"
	}),
	share: lucideIcon("share-2", LucideShare2, {
		"aria-hidden": "true"
	}),
	download: lucideIcon("download", LucideDownload, {
		"aria-hidden": "true"
	}),
	settings: lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	})
};
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline",
		size: "sm",
		"aria-label": "Filter"
	}, icons.filter), Button({
		variant: "outline",
		size: "sm",
		"aria-label": "Sort"
	}, icons.sort), ButtonGroupSeparator(), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "sm",
		"aria-label": "More options"
	}, icons.more)), DropdownMenuContent({
		align: "end",
		sideOffset: 8
	}, DropdownMenuGroup(DropdownMenuItem(icons.copy, "Copy link"), DropdownMenuItem(icons.share, "Share"), DropdownMenuItem(icons.download, "Export"), DropdownMenuSeparator(), DropdownMenuItem(icons.settings, "Settings")))));
}
