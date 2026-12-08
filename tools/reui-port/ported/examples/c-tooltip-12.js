// Ported from ReUI's c-tooltip-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, el("span", {
		class: "cursor-not-allowed"
	}, Button({
		variant: "outline",
		disabled: true
	}, "Delete Project"))), TooltipContent(el("p", {
		class: "text-sm"
	}, "You need admin access to delete projects")))));
}
