// Ported from ReUI's c-button-49 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button } from "@nemanjan00/qrp-shadcdn";
import { ChevronLeft } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Button({
		variant: "link",
		as: "a",
		href: "#"
	}, lucideIcon("chevron-left", ChevronLeft, {
		"data-icon": "inline-start",
		"aria-hidden": "true"
	}), "Go back");
}
