// Ported from ReUI's c-sonner-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: () => toast("Event has been created"),
		variant: "outline",
		class: "w-fit"
	}, "Show Toast"));
}
