// Ported from ReUI's c-item-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
const activities = [{
	name: "Sarah Chen",
	avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
	action: "deployed",
	target: "v2.4.1 to production",
	badge: "success-light",
	time: "5 min ago"
}, {
	name: "Marcus Johnson",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	action: "merged",
	target: "feat/dark-mode into main",
	badge: "info-light",
	time: "32 min ago"
}, {
	name: "Emily Park",
	avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80",
	action: "opened",
	target: "issue #284: Fix mobile nav",
	badge: "warning-light",
	time: "1 hour ago"
}];
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-md flex-col"
	}, ItemGroup(activities.map((activity) => el("div", {}, Item({
		variant: "outline",
		size: "xs"
	}, ItemMedia(Avatar({
		size: "sm"
	}, AvatarImage({
		src: activity.avatar,
		alt: activity.name
	}), AvatarFallback(activity.name.split(" ").map(n => n[0]).join("")))), ItemContent(ItemTitle(activity.name), ItemDescription(Badge({
		variant: activity.badge,
		size: "xs",
		class: "mr-1 align-text-top"
	}, activity.action), activity.target)), ItemActions(el("span", {
		class: "text-muted-foreground text-xs whitespace-nowrap"
	}, activity.time)))))));
}
