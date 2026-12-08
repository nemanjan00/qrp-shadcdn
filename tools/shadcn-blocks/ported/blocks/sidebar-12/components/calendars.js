// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block sidebar-12: sidebar-12/components/calendars.tsx.
// Finished by hand: `<SidebarGroupLabel asChild><CollapsibleTrigger>` becomes
// CollapsibleTrigger adopting the label rendered as a button (qrp-shadcdn's `as`).
import { el } from "@nemanjan00/qrp";
import { Collapsible, CollapsibleContent, CollapsibleTrigger, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarSeparator } from "@nemanjan00/qrp-shadcdn";
import { Check as LucideCheck, ChevronRight as LucideChevronRight } from "lucide";
import { lucideIcon } from "../../../lib/lucide.js";
export function Calendars({
	calendars
} = {}) {
	return [calendars.map((calendar, index) => Array.of(SidebarGroup({
		class: "py-0"
	}, Collapsible({
		defaultOpen: index === 0,
		class: "group/collapsible"
	}, CollapsibleTrigger(SidebarGroupLabel({
		as: "button",
		type: "button",
		class: "group/label w-full text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
	}, calendar.name, " ", lucideIcon("chevron-right", LucideChevronRight, {
		class: "ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90"
	}))), CollapsibleContent(SidebarGroupContent(SidebarMenu(calendar.items.map((item, index) => SidebarMenuItem(SidebarMenuButton(el("div", {
		"data-active": index < 2,
		class: "group/calendar-item flex aspect-square size-4 shrink-0 items-center justify-center rounded-sm border border-sidebar-border text-sidebar-primary-foreground data-[active=true]:border-sidebar-primary data-[active=true]:bg-sidebar-primary"
	}, lucideIcon("check", LucideCheck, {
		class: "hidden size-3 group-data-[active=true]/calendar-item:block"
	})), item)))))))), SidebarSeparator({
		class: "mx-0"
	})))];
}