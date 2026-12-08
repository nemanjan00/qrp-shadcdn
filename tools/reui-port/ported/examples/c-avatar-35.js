// Ported from ReUI's c-avatar-35 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronsUpDown as LucideChevronsUpDown, LogOut as LucideLogOut, Plus as LucidePlus, Settings as LucideSettings, User as LucideUser } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		size: "sm",
		class: "rounded-full h-8 gap-1.5 pr-2.5 pl-1"
	}, Avatar({
		class: "border-background size-6 border"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1542595913-85d69b0edbaf?w=96&h=96&dpr=2&q=80",
		alt: "Liam Thompson"
	}), AvatarFallback("LT")), el("span", {
		class: "text-xs font-medium"
	}, "Liam Thompson"), lucideIcon("chevrons-up-down", LucideChevronsUpDown, {
		class: "size-3.5 opacity-60",
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		class: "w-44",
		align: "center",
		sideOffset: 8
	}, DropdownMenuGroup(DropdownMenuLabel("Management"), DropdownMenuItem(lucideIcon("user", LucideUser, {
		"aria-hidden": "true"
	}), el("span", {}, "Profile")), DropdownMenuItem(lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	}), el("span", {}, "Settings"))), DropdownMenuSeparator(), DropdownMenuGroup(DropdownMenuItem(lucideIcon("user", LucideUser, {
		"aria-hidden": "true"
	}), el("span", {}, "Teams")), DropdownMenuItem(lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	}), el("span", {}, "Invite"))), DropdownMenuSeparator(), DropdownMenuItem({
		variant: "destructive"
	}, lucideIcon("log-out", LucideLogOut, {
		"aria-hidden": "true"
	}), el("span", {}, "Log out"))));
}
