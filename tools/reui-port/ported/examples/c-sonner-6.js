// Ported from ReUI's c-sonner-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: () => toast("Message archived", {
			description: "The conversation has been moved to archive.",
			action: {
				label: "Undo",
				onClick: () => toast.success("Action undone")
			}
		}),
		variant: "outline",
		class: "w-fit"
	}, "Toast with Action"));
}
