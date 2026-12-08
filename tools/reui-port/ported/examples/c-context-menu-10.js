// Ported from ReUI's c-context-menu-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ContextMenu, ContextMenuContent, ContextMenuGroup, ContextMenuItem, ContextMenuSeparator, ContextMenuSub, ContextMenuSubContent, ContextMenuSubTrigger, ContextMenuTrigger, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@nemanjan00/qrp-shadcdn";
import { Clipboard, Copy, Scissors, Trash } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex w-full items-center justify-center p-12"
	}, Dialog(DialogTrigger({
		asChild: true,
		render: Button({
			variant: "outline"
		})
	}, "Open Dialog"), DialogContent(DialogHeader(DialogTitle("Context Menu Example"), DialogDescription("Right click on the area below to see the context menu.")), ContextMenu(ContextMenuTrigger({
		class: "text-muted-foreground rounded-lg flex aspect-[2/0.5] w-full items-center justify-center border border-dashed text-sm"
	}, "Right click here"), ContextMenuContent(ContextMenuGroup(ContextMenuItem(lucideIcon("copy", Copy, {}), "Copy"), ContextMenuItem(lucideIcon("scissors", Scissors, {}), "Cut"), ContextMenuItem(lucideIcon("clipboard", Clipboard, {}), "Paste")), ContextMenuSeparator(), ContextMenuSub(ContextMenuSubTrigger("More Options"), ContextMenuSubContent(ContextMenuGroup(ContextMenuItem("Save Page..."), ContextMenuItem("Create Shortcut..."), ContextMenuItem("Name Window...")), ContextMenuSeparator(), ContextMenuGroup(ContextMenuItem("Developer Tools")))), ContextMenuSeparator(), ContextMenuGroup(ContextMenuItem({
		variant: "destructive"
	}, lucideIcon("trash", Trash, {}), "Delete")))))));
}
