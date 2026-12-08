// Ported from ReUI's c-button-group-53 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage, Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Separator } from "@nemanjan00/qrp-shadcdn";
import { Archive as LucideArchive, Calendar as LucideCalendar, ChevronDown as LucideChevronDown, Copy as LucideCopy, Eye as LucideEye, File as LucideFile, History as LucideHistory, MoreHorizontal as LucideMoreHorizontal, Send as LucideSend, Trash as LucideTrash } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const viewers = [{
	src: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	initials: "SC",
	name: "Sarah Chen"
}, {
	src: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	initials: "AJ",
	name: "Alex Johnson"
}];
export default function Pattern() {
	return el("div", {
		class: "flex shrink-0 items-center gap-2"
	}, AvatarGroup(viewers.map(viewer => Avatar({
		size: "sm"
	}, AvatarImage({
		src: viewer.src,
		alt: viewer.name
	}), AvatarFallback(viewer.initials)))), Separator({
		orientation: "vertical",
		class: "my-auto h-4"
	}), Button({
		variant: "outline",
		size: "sm"
	}, lucideIcon("eye", LucideEye, {
		"aria-hidden": "true"
	}), el("span", {
		class: "hidden md:block"
	}, "Preview")), ButtonGroup({
		class: "**:data-[slot=button]:border-r-0"
	}, Button({
		size: "sm"
	}, lucideIcon("send", LucideSend, {
		"aria-hidden": "true"
	}), "Publish"), ButtonGroupSeparator({
		class: "bg-primary/72"
	}), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		size: "icon-sm",
		class: "border-primary-foreground/20 rounded-l-none border-l",
		"aria-label": "More publish options"
	}, lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		sideOffset: 8,
		align: "end",
		class: "w-48"
	}, DropdownMenuGroup(DropdownMenuItem(lucideIcon("calendar", LucideCalendar, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "Schedule for later"), DropdownMenuItem(lucideIcon("file", LucideFile, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "Save as draft"))))), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "ghost",
		size: "icon-sm",
		"aria-label": "More actions"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		sideOffset: 8,
		align: "end",
		class: "w-40"
	}, DropdownMenuGroup(DropdownMenuItem(lucideIcon("copy", LucideCopy, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "Duplicate"), DropdownMenuItem(lucideIcon("history", LucideHistory, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "View history"), DropdownMenuItem(lucideIcon("archive", LucideArchive, {
		class: "size-4 opacity-60",
		"aria-hidden": "true"
	}), "Archive"), DropdownMenuSeparator(), DropdownMenuItem({
		variant: "destructive"
	}, lucideIcon("trash", LucideTrash, {
		"aria-hidden": "true"
	}), "Delete")))));
}
