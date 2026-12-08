// Ported from ReUI's c-icon-tile-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Settings2 } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, IconTile({
		as: "a",
		href: "#",
		"aria-label": "Open settings",
		variant: "elevated",
		class: "hover:bg-accent focus-visible:ring-ring focus-visible:ring-offset-background transition-colors outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
	}, lucideIcon("settings-2", Settings2, {
		"aria-hidden": "true"
	})));
}
