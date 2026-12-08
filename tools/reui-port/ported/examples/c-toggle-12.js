// Ported from ReUI's c-toggle-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Toggle, Tooltip, TooltipContent, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Pin } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Tooltip(TooltipTrigger({ asChild: true }, Toggle({
		variant: "outline",
		"aria-label": "Pin to sidebar"
	}, lucideIcon("pin", Pin, {}))), TooltipContent(el("p", {
		class: "text-sm"
	}, "Pin to sidebar"))));
}
