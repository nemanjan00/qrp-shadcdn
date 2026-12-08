// Ported from ReUI's c-kbd-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Kbd, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Save as LucideSave } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		size: "icon-sm",
		variant: "outline"
	}, lucideIcon("save", LucideSave, {}))), TooltipContent({
		class: "pr-1.5"
	}, el("div", {
		class: "flex items-center gap-2"
	}, "Save Changes ", Kbd("S"))))));
}
