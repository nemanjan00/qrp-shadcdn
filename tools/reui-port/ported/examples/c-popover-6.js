// Ported from ReUI's c-popover-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "h-auto justify-start py-1.5"
	}, Avatar({
		class: "size-8"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=96&h=96&dpr=2&q=80",
		alt: "Marcus Chen"
	}), AvatarFallback("MC")), el("div", {
		class: "space-y-0.5 text-left"
	}, el("p", {
		class: "leading-none font-medium"
	}, "Marcus Chen"), el("p", {
		class: "text-muted-foreground"
	}, "@mchen_design")))), PopoverContent({
		class: "w-64"
	}, el("div", {
		class: "flex flex-col gap-2.5"
	}, el("div", {
		class: "flex items-start justify-between"
	}, Avatar({
		class: "size-12"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=112&h=112&dpr=2&q=80",
		alt: "Marcus Chen"
	}), AvatarFallback("MC")), Button({
		size: "sm",
		variant: "outline"
	}, "Follow")), el("div", {
		class: "space-y-1"
	}, el("h4", {
		class: "leading-none font-semibold"
	}, "Marcus Chen"), el("p", {
		class: "text-muted-foreground"
	}, "@mchen_design")), el("p", {
		class: "leading-relaxed"
	}, "Product Designer specializing in design systems."), el("div", {
		class: "flex items-center gap-4"
	}, el("div", {
		class: "flex items-center gap-1"
	}, el("span", {
		class: "font-semibold tabular-nums"
	}, "1.2k"), el("span", {
		class: "text-muted-foreground"
	}, "Followers")), el("div", {
		class: "flex items-center gap-1"
	}, el("span", {
		class: "font-semibold tabular-nums"
	}, "482"), el("span", {
		class: "text-muted-foreground"
	}, "Following")))))));
}
