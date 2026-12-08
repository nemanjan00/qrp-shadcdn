// Ported from ReUI's c-sonner-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "grid grid-cols-3 gap-2"
	}, Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Quick notice", {
			description: "Disappears in 2 seconds.",
			duration: 2000
		})
	}, "2s Duration"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Standard notice", {
			description: "Disappears in 5 seconds.",
			duration: 5000
		})
	}, "5s Duration"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Extended notice", {
			description: "Stays for 10 seconds.",
			duration: 10000
		})
	}, "10s Duration"), Button({
		size: "sm",
		variant: "outline",
		class: "col-span-3 w-full",
		onclick: () => toast("Persistent notice", {
			description: "This toast stays until dismissed.",
			duration: Infinity,
			closeButton: true
		})
	}, "Persistent"));
}
