// Ported from ReUI's c-tooltip-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center p-3"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: false }, Avatar(AvatarImage({
		src: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
		alt: "Emma Wilson"
	}), AvatarFallback("SC"))), TooltipContent({
		class: "flex items-center gap-2 p-2"
	}, Avatar(AvatarImage({
		src: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
		alt: "Emma Wilson"
	}), AvatarFallback("SC")), el("div", {
		class: "flex flex-col gap-0.5"
	}, el("div", {
		class: "flex items-center gap-1"
	}, el("span", {
		class: "font-semibold"
	}, "Emma Wilson"), Badge({
		variant: "info",
		size: "xs"
	}, "Admin")), el("p", {
		class: "opacity-80"
	}, "emma@example.com"))))));
}
