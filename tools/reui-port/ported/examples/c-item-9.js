// Ported from ReUI's c-item-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { MoreHorizontal as LucideMoreHorizontal } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const members = [{
	name: "Sarah Chen",
	email: "sarah@example.com",
	avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
	role: "Admin",
	roleVariant: "default"
}, {
	name: "Alex Johnson",
	email: "alex@example.com",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	role: "Editor",
	roleVariant: "info-light"
}, {
	name: "Emily Park",
	email: "emily@example.com",
	avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80",
	role: "Viewer",
	roleVariant: "outline"
}];
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-md flex-col"
	}, ItemGroup(members.map((member) => el("div", {}, Item({
		variant: "outline",
		size: "xs"
	}, ItemMedia(Avatar(AvatarImage({
		src: member.avatar,
		alt: member.name
	}), AvatarFallback(member.name.split(" ").map(n => n[0]).join("")))), ItemContent(ItemTitle(member.name), ItemDescription(member.email)), ItemActions(Badge({
		variant: member.roleVariant,
		size: "sm"
	}, member.role), DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "icon",
		class: "ml-1 size-7"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {}), el("span", {
		class: "sr-only"
	}, "Actions"))), DropdownMenuContent({
		align: "end"
	}, DropdownMenuItem("Change Role"), DropdownMenuItem("View Profile"), DropdownMenuSeparator(), DropdownMenuItem({
		variant: "destructive"
	}, "Remove")))))))));
}
