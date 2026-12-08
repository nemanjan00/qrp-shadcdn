// Ported from ReUI's c-button-50 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button } from "@nemanjan00/qrp-shadcdn";
import { ChevronLeft } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Button({
		variant: "link",
		class: "group/back-button",
		as: "a",
		href: "#"
	}, lucideIcon("chevron-left", ChevronLeft, {
		"data-icon": "inline-start",
		"aria-hidden": "true",
		class: "transition-transform duration-200 group-hover/back-button:-translate-x-1"
	}), "Go back");
}
