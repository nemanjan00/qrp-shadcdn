// Ported from ReUI's c-button-group-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ButtonGroup, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { AlertTriangle as LucideAlertTriangle, Check as LucideCheck, Copy as LucideCopy, EllipsisVertical as LucideEllipsisVertical, MessageCircle as LucideMessageCircle, Trash as LucideTrash, Upload as LucideUpload, UserRoundX as LucideUserRoundX, VolumeX as LucideVolumeX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline"
	}, lucideIcon("message-circle", LucideMessageCircle, {
		"aria-hidden": "true"
	}), el("span", {}, "Conversation")), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("ellipsis-vertical", LucideEllipsisVertical, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-56"
	}, DropdownMenuGroup(DropdownMenuItem(lucideIcon("volume-x", LucideVolumeX, {
		"aria-hidden": "true"
	}), "Mute Conversation"), DropdownMenuItem(lucideIcon("check", LucideCheck, {
		"aria-hidden": "true"
	}), "Mark as Read"), DropdownMenuItem(lucideIcon("alert-triangle", LucideAlertTriangle, {
		"aria-hidden": "true"
	}), "Report Conversation"), DropdownMenuItem(lucideIcon("user-round-x", LucideUserRoundX, {
		"aria-hidden": "true"
	}), "Block User"), DropdownMenuItem(lucideIcon("upload", LucideUpload, {
		"aria-hidden": "true"
	}), "Share Conversation"), DropdownMenuItem(lucideIcon("copy", LucideCopy, {
		"aria-hidden": "true"
	}), "Copy Link")), DropdownMenuSeparator(), DropdownMenuGroup(DropdownMenuItem({
		variant: "destructive"
	}, lucideIcon("trash", LucideTrash, {
		"aria-hidden": "true"
	}), "Delete Conversation")))));
}
