// Ported from ReUI's c-sonner-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Separator, toast } from "@nemanjan00/qrp-shadcdn";
const reviewers = [{
	name: "Alex Johnson",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	initials: "AJ"
}, {
	name: "Sarah Chen",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	initials: "SC"
}, {
	name: "David Kim",
	avatar: "https://images.unsplash.com/photo-1607990281513-2c110a25bd8c?w=96&h=96&dpr=2&q=80",
	initials: "DK"
}];
export default function Pattern() {
	const showToast = () => {
		toast.custom(() => el("div", {
			class: "bg-invert text-invert-foreground rounded-md flex w-[356px] flex-col gap-3 border border-transparent p-4 shadow-lg"
		}, el("div", {
			class: "flex items-center justify-between"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "Pull Request #284"), el("span", {
			class: "text-invert-foreground/40 text-xs"
		}, "2m ago")), el("p", {
			class: "text-invert-foreground/70 text-sm"
		}, "All reviewers approved. Ready to merge into", " ", el("code", {
			class: "bg-background/10 rounded px-1 py-0.5 font-mono text-xs"
		}, "main")), Separator({
			class: "bg-border/10"
		}), el("div", {
			class: "flex items-center justify-between"
		}, el("div", {
			class: "flex -space-x-2"
		}, reviewers.map(reviewer => Avatar({
			class: "border-invert size-6 border-2"
		}, AvatarImage({
			src: reviewer.avatar,
			alt: reviewer.name
		}), AvatarFallback({
			class: "text-[10px]"
		}, reviewer.initials)))), el("div", {
			class: "flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			class: "bg-background/10 border-border/10 text-invert-foreground",
			onclick: () => toast.dismiss()
		}, "View"), Button({
			size: "xs",
			class: "border-green-800 bg-green-500 text-white hover:border-green-900 hover:bg-green-600",
			onclick: () => {
				toast.dismiss();
				toast.success("Merged successfully");
			}
		}, "Merge")))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "PR Merge Toast"));
}
