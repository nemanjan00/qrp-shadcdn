// Ported from ReUI's c-avatar-29 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Plus as LucidePlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return TooltipProvider(el("div", {
		class: "flex gap-2"
	}, AvatarGroup(Avatar(AvatarImage({
		src: "https://github.com/leerob.png",
		alt: "@leerob"
	}), AvatarFallback("CN")), Avatar(AvatarImage({
		src: "https://github.com/maxleiter.png",
		alt: "@maxleiter"
	}), AvatarFallback("LR")), Avatar(AvatarImage({
		src: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
		alt: "emma@example.com"
	}), AvatarFallback("EW")), AvatarGroupCount("+5")), Tooltip(TooltipTrigger({ asChild: false }, Button({
		variant: "outline",
		size: "icon",
		class: "rounded-full"
	}, lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	}))), TooltipContent("Add user"))));
}
