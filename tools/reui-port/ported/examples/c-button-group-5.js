// Ported from ReUI's c-button-group-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage, Button, ButtonGroup, ButtonGroupText, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Clock as LucideClock, ExternalLink as LucideExternalLink, MoreHorizontal as LucideMoreHorizontal, Plus as LucidePlus, Settings as LucideSettings, User as LucideUser, Users as LucideUsers } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const team = [{
	name: "Shadcn",
	src: "https://github.com/shadcn.png",
	fallback: "CN"
}, {
	name: "Max",
	src: "https://github.com/maxleiter.png",
	fallback: "ML"
}, {
	name: "Evil Rabbit",
	src: "https://github.com/evilrabbit.png",
	fallback: "ER"
}];
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline"
	}, lucideIcon("users", LucideUsers, {
		"aria-hidden": "true"
	}), el("span", {}, "Team")), ButtonGroupText({
		class: "gap-0 bg-transparent"
	}, AvatarGroup(team.map(member => Avatar({
		class: "size-5"
	}, AvatarImage({
		src: member.src,
		alt: member.name
	}), AvatarFallback(member.fallback)))), el("div", {
		class: "ml-2 flex items-center gap-1"
	}, el("span", {
		class: "size-1.5 rounded-full bg-green-500"
	}), el("span", {
		class: "text-muted-foreground text-xs font-medium"
	}, "3 Live"))), Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	})), Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("clock", LucideClock, {
		"aria-hidden": "true"
	})), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-48"
	}, DropdownMenuGroup(DropdownMenuLabel("Team Settings"), DropdownMenuSeparator(), DropdownMenuItem(lucideIcon("user", LucideUser, {
		"aria-hidden": "true"
	}), el("span", {}, "Manage members")), DropdownMenuItem(lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	}), el("span", {}, "Team preferences"))), DropdownMenuSeparator(), DropdownMenuItem(lucideIcon("external-link", LucideExternalLink, {
		"aria-hidden": "true"
	}), el("span", {}, "Open dashboard")))));
}
