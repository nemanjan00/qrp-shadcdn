// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block sidebar-10: sidebar-10/components/nav-actions.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@nemanjan00/qrp-shadcdn";
import { ArrowDown as LucideArrowDown, ArrowUp as LucideArrowUp, Bell as LucideBell, Copy as LucideCopy, CornerUpLeft as LucideCornerUpLeft, CornerUpRight as LucideCornerUpRight, FileText as LucideFileText, GalleryVerticalEnd as LucideGalleryVerticalEnd, LineChart as LucideLineChart, Link as LucideLink, MoreHorizontal as LucideMoreHorizontal, Settings2 as LucideSettings2, Star as LucideStar, Trash as LucideTrash, Trash2 as LucideTrash2 } from "lucide";
import { lucideIcon } from "../../../lib/lucide.js";
const data = [[{
	label: "Customize Page",
	icon: props => lucideIcon("settings-2", LucideSettings2, props)
}, {
	label: "Turn into wiki",
	icon: props => lucideIcon("file-text", LucideFileText, props)
}], [{
	label: "Copy Link",
	icon: props => lucideIcon("link", LucideLink, props)
}, {
	label: "Duplicate",
	icon: props => lucideIcon("copy", LucideCopy, props)
}, {
	label: "Move to",
	icon: props => lucideIcon("corner-up-right", LucideCornerUpRight, props)
}, {
	label: "Move to Trash",
	icon: props => lucideIcon("trash-2", LucideTrash2, props)
}], [{
	label: "Undo",
	icon: props => lucideIcon("corner-up-left", LucideCornerUpLeft, props)
}, {
	label: "View analytics",
	icon: props => lucideIcon("line-chart", LucideLineChart, props)
}, {
	label: "Version History",
	icon: props => lucideIcon("gallery-vertical-end", LucideGalleryVerticalEnd, props)
}, {
	label: "Show delete pages",
	icon: props => lucideIcon("trash", LucideTrash, props)
}, {
	label: "Notifications",
	icon: props => lucideIcon("bell", LucideBell, props)
}], [{
	label: "Import",
	icon: props => lucideIcon("arrow-up", LucideArrowUp, props)
}, {
	label: "Export",
	icon: props => lucideIcon("arrow-down", LucideArrowDown, props)
}]];
export function NavActions() {
	const s = state({
		isOpen: false
	});
	// React's mount effect: open the popover once the trigger is in the page.
	queueMicrotask(() => {
		s.isOpen = true;
	});
	return el("div", {
		class: "flex items-center gap-2 text-sm"
	}, el("div", {
		class: "hidden font-medium text-muted-foreground md:inline-block"
	}, "Edit Oct 08"), Button({
		variant: "ghost",
		size: "icon",
		class: "h-7 w-7"
	}, lucideIcon("star", LucideStar, {})), Popover({
		open: () => s.isOpen,
		onOpenChange: value => {
			s.isOpen = value;
		}
	}, PopoverTrigger({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "icon",
		class: "h-7 w-7 data-[state=open]:bg-accent"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {}))), PopoverContent({
		class: "w-56 overflow-hidden rounded-lg p-0",
		align: "end"
	}, Sidebar({
		collapsible: "none",
		class: "bg-transparent"
	}, SidebarContent(data.map(group => SidebarGroup({
		class: "border-b last:border-none"
	}, SidebarGroupContent({
		class: "gap-0"
	}, SidebarMenu(group.map(item => SidebarMenuItem(SidebarMenuButton(item.icon({}), " ", el("span", {}, item.label)))))))))))));
}