// Ported from ReUI's c-sonner-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const showToast = () => {
		toast("Event has been created", {
			description: "Monday, January 3rd at 6:00pm"
		});
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "Show Toast with Description"));
}
