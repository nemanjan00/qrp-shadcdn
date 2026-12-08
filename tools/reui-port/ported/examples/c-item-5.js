// Ported from ReUI's c-item-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-md flex-col"
	}, ItemGroup(Item({
		variant: "outline",
		size: "xs"
	}, ItemMedia(Avatar(AvatarImage({
		src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
		alt: "Sarah Chen"
	}), AvatarFallback("SC"))), ItemContent(ItemTitle("Sarah Chen"), ItemDescription("Team Lead")), ItemActions(Badge({
		variant: "success",
		size: "sm"
	}, "Online"))), Item({
		variant: "outline",
		size: "xs"
	}, ItemMedia(Avatar(AvatarImage({
		src: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
		alt: "Alex Johnson"
	}), AvatarFallback("AJ"))), ItemContent(ItemTitle("Alex Johnson"), ItemDescription("Developer")), ItemActions(Badge({
		variant: "warning",
		size: "sm"
	}, "Away"))), Item({
		variant: "outline",
		size: "xs"
	}, ItemMedia(Avatar(AvatarImage({
		src: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=96&h=96&dpr=2&q=80",
		alt: "David Kim"
	}), AvatarFallback("DK"))), ItemContent(ItemTitle("David Kim"), ItemDescription("Designer")), ItemActions(Badge({
		variant: "outline",
		size: "sm"
	}, "Offline")))));
}
