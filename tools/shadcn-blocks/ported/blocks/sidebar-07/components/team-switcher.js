// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block sidebar-07: sidebar-07/components/team-switcher.tsx.
// By hand: the active team is state, and the trigger's logo and labels read it.
import { el, state } from "@nemanjan00/qrp";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useIsMobile } from "@nemanjan00/qrp-shadcdn";
import { ChevronsUpDown as LucideChevronsUpDown, Plus as LucidePlus } from "lucide";
import { lucideIcon } from "../../../lib/lucide.js";
export function TeamSwitcher({
	teams
} = {}) {
	const isMobile = useIsMobile();
	const s = state({ active: 0 });
	if (!teams[0]) {
		return null;
	}
	const active = () => teams[s.active];
	return SidebarMenu(SidebarMenuItem(DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, SidebarMenuButton({
		size: "lg",
		class: "data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
	}, el("div", {
		class: "flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"
	}, () => active().logo({ class: "size-4" })), el("div", {
		class: "grid flex-1 text-left text-sm leading-tight"
	}, el("span", {
		class: "truncate font-medium"
	}, () => active().name), el("span", {
		class: "truncate text-xs"
	}, () => active().plan)), lucideIcon("chevrons-up-down", LucideChevronsUpDown, {
		class: "ml-auto"
	}))), DropdownMenuContent({
		class: "w-(--qrp-anchor-width) min-w-56 rounded-lg",
		align: "start",
		side: isMobile() ? "bottom" : "right",
		sideOffset: 4
	}, DropdownMenuLabel({
		class: "text-xs text-muted-foreground"
	}, "Teams"), teams.map((team, index) => DropdownMenuItem({
		onclick: () => {
			s.active = index;
		},
		class: "gap-2 p-2"
	}, el("div", {
		class: "flex size-6 items-center justify-center rounded-md border"
	}, team.logo({
		class: "size-3.5 shrink-0"
	})), team.name, DropdownMenuShortcut("⌘", index + 1))), DropdownMenuSeparator(), DropdownMenuItem({
		class: "gap-2 p-2"
	}, el("div", {
		class: "flex size-6 items-center justify-center rounded-md border bg-transparent"
	}, lucideIcon("plus", LucidePlus, {
		class: "size-4"
	})), el("div", {
		class: "font-medium text-muted-foreground"
	}, "Add team"))))));
}
