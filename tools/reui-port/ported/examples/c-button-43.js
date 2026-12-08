// Ported from ReUI's c-button-43 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Menu, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		open: false
	});
	// Both icons stay mounted; only their classes change, so the swap animates.
	return Button({
		size: "icon",
		variant: "outline",
		"aria-label": () => (s.open ? "Close menu" : "Open menu"),
		"aria-expanded": () => String(s.open),
		onclick: () => {
			s.open = !s.open;
		}
	}, el("span", {
		class: "relative flex size-4 items-center justify-center"
	}, lucideIcon("menu", Menu, {
		"aria-hidden": "true",
		class: cn("absolute size-4 transition-all duration-200", () => (s.open ? "scale-75 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100"))
	}), lucideIcon("x", X, {
		"aria-hidden": "true",
		class: cn("absolute size-4 transition-all duration-200", () => (s.open ? "scale-100 rotate-0 opacity-100" : "scale-75 -rotate-90 opacity-0"))
	})));
}
