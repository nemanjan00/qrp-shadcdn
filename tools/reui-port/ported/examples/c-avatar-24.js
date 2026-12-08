// Ported from ReUI's c-avatar-24 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, cn } from "@nemanjan00/qrp-shadcdn";
const avatars = [{
	src: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
	fallback: "DK",
	name: "David Kim"
}, {
	src: "https://github.com/maxleiter.png",
	fallback: "ML",
	name: "Max Leiter"
}, {
	src: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80",
	fallback: "ER",
	name: "James Brown"
}, {
	src: "https://github.com/pranathip.png",
	fallback: "JW",
	name: "Jenny Wilson"
}];
export default function Pattern() {
	return TooltipProvider(el("div", {
		class: "group/avatars flex items-center px-2 py-4"
	}, avatars.map((avatar, index) => el("div", {
		style: {
			"--index": index,
			zIndex: avatars.length - index
		},
		class: "group/avatar-item translate-x-[calc(var(--index)*-8px)] transition-all duration-300 ease-in-out will-change-transform group-hover/avatars:translate-x-[calc(var(--index)*6px)]"
	}, Tooltip(TooltipTrigger({ asChild: true }, Avatar({
		class: cn("ring-background origin-center ring-2 transition-transform duration-300 ease-in-out", "group-hover/avatar-item:scale-110")
	}, AvatarImage({
		src: avatar.src,
		alt: avatar.name
	}), AvatarFallback({
		class: "text-xs"
	}, avatar.fallback))), TooltipContent({
		sideOffset: 10
	}, avatar.name))))));
}
