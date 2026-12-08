// Ported from ReUI's c-sonner-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: () => toast("Confirm deletion", {
			description: "This item will be permanently deleted. This action cannot be undone.",
			action: {
				label: "Delete",
				onClick: () => toast.success("Item deleted")
			},
			cancel: {
				label: "Cancel",
				onClick: () => {}
			}
		}),
		variant: "outline",
		class: "w-fit"
	}, "Confirm Action"));
}
