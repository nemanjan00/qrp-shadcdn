// Ported from ReUI's c-sonner-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "grid grid-cols-3 gap-2"
	}, Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast("Default notification")
	}, "Default"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast.success("Operation completed", {
			classNames: {
				icon: "text-green-500"
			}
		})
	}, "Success"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast.error("Operation failed", {
			classNames: {
				icon: "text-destructive"
			}
		})
	}, "Error"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast.warning("Proceed with caution", {
			classNames: {
				icon: "text-yellow-500"
			}
		})
	}, "Warning"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast.info("System update available", {
			classNames: {
				icon: "text-violet-500"
			}
		})
	}, "Info"), Button({
		size: "sm",
		variant: "outline",
		class: "w-full",
		onclick: () => toast.loading("Processing...")
	}, "Loading"));
}
