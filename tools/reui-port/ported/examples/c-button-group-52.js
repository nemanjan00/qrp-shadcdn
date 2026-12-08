// Ported from ReUI's c-button-group-52 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { FileText as LucideFileText, Image as LucideImage, MoreHorizontal as LucideMoreHorizontal, Pencil as LucidePencil, RefreshCw as LucideRefreshCw, Share2 as LucideShare2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const icons = {
	refresh: lucideIcon("refresh-cw", LucideRefreshCw, {
		"aria-hidden": "true"
	}),
	share: lucideIcon("share-2", LucideShare2, {
		"aria-hidden": "true"
	}),
	more: lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}),
	pencil: lucideIcon("pencil", LucidePencil, {
		"aria-hidden": "true"
	}),
	fileText: lucideIcon("file-text", LucideFileText, {
		"aria-hidden": "true"
	}),
	image: lucideIcon("image", LucideImage, {
		"aria-hidden": "true"
	})
};
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline",
		size: "sm",
		"aria-label": "Refresh"
	}, icons.refresh), Button({
		variant: "outline",
		size: "sm"
	}, icons.share, "Share"), ButtonGroupSeparator(), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "sm",
		"aria-label": "More options"
	}, icons.more)), DropdownMenuContent({
		align: "end",
		class: "w-44",
		sideOffset: 9
	}, DropdownMenuGroup(DropdownMenuItem(icons.pencil, "Edit dashboard"), DropdownMenuSeparator(), DropdownMenuItem(icons.fileText, "Export CSV"), DropdownMenuItem(icons.image, "Export PNG")))));
}
