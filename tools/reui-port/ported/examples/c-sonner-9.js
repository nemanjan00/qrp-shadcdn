// Ported from ReUI's c-sonner-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const showUserToast = () => {
		toast.custom(() => el("div", {
			class: "bg-popover text-popover-foreground border-border rounded-md flex w-[356px] items-start gap-3 border p-4 shadow-lg"
		}, Avatar({
			class: "size-9 shrink-0"
		}, AvatarImage({
			src: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
			alt: "Alex Johnson"
		}), AvatarFallback("AJ")), el("div", {
			class: "flex flex-1 flex-col gap-1"
		}, el("div", {
			class: "flex items-center justify-between"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "Alex Johnson"), el("span", {
			class: "text-muted-foreground text-xs"
		}, "2m ago")), el("p", {
			class: "text-muted-foreground text-sm"
		}, "Hey! I've finished the design review. Let me know when you're free to discuss."), el("div", {
			class: "mt-2 flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			onclick: () => toast.dismiss()
		}, "Dismiss"), Button({
			size: "xs",
			onclick: () => toast.dismiss()
		}, "Reply")))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showUserToast,
		variant: "outline",
		class: "w-fit"
	}, "User Message Toast"));
}
