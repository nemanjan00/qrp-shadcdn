// Ported from ReUI's c-avatar-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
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
		class: "flex -space-x-2"
	}, avatars.map((avatar) => Tooltip(TooltipTrigger({ asChild: false }, Avatar({
		class: "ring-background ring-2 transition-all duration-300 ease-in-out hover:z-1 hover:-translate-y-1 hover:shadow-md"
	}, AvatarImage({
		src: avatar.src,
		alt: avatar.name
	}), AvatarFallback({
		class: "text-xs"
	}, avatar.fallback))), TooltipContent({
		sideOffset: 10
	}, avatar.name)))));
}
