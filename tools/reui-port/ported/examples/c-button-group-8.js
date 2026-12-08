// Ported from ReUI's c-button-group-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, ButtonGroup } from "@nemanjan00/qrp-shadcdn";
import { Heart as LucideHeart } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return ButtonGroup(Button({
		variant: "outline"
	}, lucideIcon("heart", LucideHeart, {
		"aria-hidden": "true"
	}), "Like"), Button({
		variant: "outline",
		class: "w-12",
		as: "span"
	}, "1.2K"));
}
