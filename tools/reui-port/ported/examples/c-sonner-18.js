// Ported from ReUI's c-sonner-18 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: () => toast("File uploaded successfully", {
			description: "report-2025.pdf has been saved to your documents.",
			closeButton: true,
			classNames: {
				closeButton: "left-auto! -right-4! -top-1!"
			}
		}),
		variant: "outline",
		class: "w-fit"
	}, "Toast with Close Button"));
}
