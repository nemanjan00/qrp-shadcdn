// Ported from ReUI's c-sonner-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "grid grid-cols-3 gap-2"
	}, Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Top Left", {
			description: "Notification appears in the top left.",
			position: "top-left"
		})
	}, "Top Left"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Top Center", {
			description: "Notification appears in the top center.",
			position: "top-center"
		})
	}, "Top Center"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Top Right", {
			description: "Notification appears in the top right.",
			position: "top-right"
		})
	}, "Top Right"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Bottom Left", {
			description: "Notification appears in the bottom left.",
			position: "bottom-left"
		})
	}, "Bottom Left"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Bottom Center", {
			description: "Notification appears in the bottom center.",
			position: "bottom-center"
		})
	}, "Bottom Center"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Bottom Right", {
			description: "Notification appears in the bottom right.",
			position: "bottom-right"
		})
	}, "Bottom Right"));
}
