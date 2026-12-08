// Ported from ReUI's c-dropdown-menu-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, Tabs, TabsList, TabsTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Building as LucideBuilding, Check as LucideCheck, ChevronsUpDown as LucideChevronsUpDown, LifeBuoy as LucideLifeBuoy, LogOut as LucideLogOut, Monitor as LucideMonitor, Moon as LucideMoon, Phone as LucidePhone, Settings as LucideSettings, Sun as LucideSun } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const statuses = [{
	value: "available",
	label: "Available",
	color: "bg-green-500"
}, {
	value: "away",
	label: "Away",
	color: "bg-amber-500"
}, {
	value: "busy",
	label: "Busy",
	color: "bg-red-500"
}, {
	value: "offline",
	label: "Offline",
	color: "bg-gray-400"
}];
export default function Pattern() {
	const s = state({
		status: "available",
		theme: "light"
	});
	const activeStatus = () => statuses.find(status => status.value === s.status) || statuses[0];
	return el("div", {
		class: "flex items-center justify-center"
	}, DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		class: "w-40"
	}, Avatar({
		class: "size-4"
	}, AvatarImage({
		src: "https://github.com/shadcn.png"
	}), AvatarFallback("CN")), el("span", {
		class: "text-sm font-medium"
	}, "shadcn"), lucideIcon("chevrons-up-down", LucideChevronsUpDown, {
		class: "ml-auto opacity-60",
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		class: "w-60",
		align: "start",
		sideOffset: 8
	}, el("div", {
		class: "flex items-center gap-3 px-1 pt-1.5"
	}, Avatar({
		class: "size-8"
	}, AvatarImage({
		src: "https://github.com/shadcn.png"
	}), AvatarFallback("CN")), el("div", {
		class: "flex flex-col"
	}, el("span", {
		class: "text-foreground text-sm font-medium"
	}, "shadcn"), el("span", {
		class: "text-muted-foreground text-xs"
	}, "ui@shadcn.com"))), el("div", {
		class: "py-2.5"
	}, Tabs({
		value: () => s.theme,
		onValueChange: value => {
			s.theme = value;
		}
	}, TabsList({
		class: "w-full"
	}, TabsTrigger({
		value: "light",
		class: "h-6 flex-1"
	}, lucideIcon("sun", LucideSun, {
		class: "size-4",
		"aria-hidden": "true"
	})), TabsTrigger({
		value: "dark",
		class: "h-6 flex-1"
	}, lucideIcon("moon", LucideMoon, {
		class: "size-4",
		"aria-hidden": "true"
	})), TabsTrigger({
		value: "system",
		class: "h-6 flex-1"
	}, lucideIcon("monitor", LucideMonitor, {
		class: "size-4",
		"aria-hidden": "true"
	}))))), DropdownMenuGroup(DropdownMenuItem({
		onSelect: e => e.preventDefault(),
		class: "justify-between"
	}, el("span", {
		class: "flex items-center gap-2"
	}, lucideIcon("building", LucideBuilding, {
		"aria-hidden": "true"
	}), "Your Companies"), Badge({
		variant: "secondary",
		size: "sm",
		class: "rounded-full px-1.5"
	}, "12")), DropdownMenuItem({
		onSelect: e => e.preventDefault(),
		class: "justify-between"
	}, el("span", {
		class: "flex items-center gap-2"
	}, lucideIcon("phone", LucidePhone, {
		"aria-hidden": "true"
	}), "Your Numbers"), Badge({
		variant: "secondary",
		size: "sm",
		class: "rounded-full px-1.5"
	}, "2"))), DropdownMenuSub(DropdownMenuSubTrigger(el("span", {
		class: "flex items-center gap-2"
	}, el("span", {
		class: () => cn("size-2 rounded-full", activeStatus().color)
	}), () => activeStatus().label)), DropdownMenuSubContent({
		class: "w-40"
	}, statuses.map(status => DropdownMenuItem({
		onclick: () => {
			s.status = status.value;
		},
		class: "justify-between"
	}, el("span", {
		class: "flex items-center gap-2"
	}, el("span", {
		class: `size-2 rounded-full ${status.color}`
	}), status.label), when(() => s.status === status.value, () => lucideIcon("check", LucideCheck, {
		class: "text-muted-foreground size-4",
		"aria-hidden": "true"
	})))))), DropdownMenuSeparator(), DropdownMenuGroup(DropdownMenuItem(lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	}), "Settings"), DropdownMenuItem(lucideIcon("life-buoy", LucideLifeBuoy, {
		"aria-hidden": "true"
	}), "Help Center")), DropdownMenuSeparator(), DropdownMenuItem({
		variant: "destructive"
	}, lucideIcon("log-out", LucideLogOut, {
		"aria-hidden": "true"
	}), "Logout"))));
}
