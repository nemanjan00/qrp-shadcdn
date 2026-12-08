// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block sidebar-06: sidebar-06/components/nav-main.tsx.
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, SidebarGroup, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useIsMobile } from "@nemanjan00/qrp-shadcdn";
import { MoreHorizontal as LucideMoreHorizontal } from "lucide";
import { lucideIcon } from "../../../lib/lucide.js";
// Radix finds DropdownMenu's parts anywhere inside it; qrp-shadcdn's root takes
// its content as a direct child, so it wraps the item's trigger and content.
export function NavMain({
	items
} = {}) {
	const isMobile = useIsMobile();
	return SidebarGroup(SidebarMenu(items.map(item => SidebarMenuItem(DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, SidebarMenuButton({
		class: "data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
	}, item.title, " ", lucideIcon("more-horizontal", LucideMoreHorizontal, {
		class: "ml-auto"
	}))), item.items?.length ? DropdownMenuContent({
		side: isMobile() ? "bottom" : "right",
		align: isMobile() ? "end" : "start",
		class: "min-w-56 rounded-lg"
	}, item.items.map(item => DropdownMenuItem({
		as: "a",
		href: item.url
	}, item.title))) : null)))));
}