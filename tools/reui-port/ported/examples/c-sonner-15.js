// Ported from ReUI's c-sonner-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const showToast = () => {
		toast.custom(() => el("div", {
			class: "bg-invert text-invert-foreground rounded-md flex w-[356px] items-start gap-3 border border-transparent p-4 shadow-lg"
		}, Avatar({
			class: "border-border/10 size-9 shrink-0 border"
		}, AvatarImage({
			src: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
			alt: "Sarah Chen"
		}), AvatarFallback("SC")), el("div", {
			class: "flex flex-1 flex-col gap-1"
		}, el("div", {
			class: "flex items-center justify-between"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "Sarah Chen"), el("span", {
			class: "text-invert-foreground/40 text-xs"
		}, "Just now")), el("p", {
			class: "text-invert-foreground/70 text-sm"
		}, "Invited you to collaborate on \"Design System v2\""), el("div", {
			class: "mt-2 flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			class: "bg-background/10 border-border/10 text-invert-foreground",
			onclick: () => toast.dismiss()
		}, "Decline"), Button({
			size: "xs",
			class: "border-blue-800 bg-blue-500 text-white hover:border-blue-900 hover:bg-blue-600",
			onclick: () => toast.dismiss()
		}, "Accept")))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "Invert Invite Toast"));
}
