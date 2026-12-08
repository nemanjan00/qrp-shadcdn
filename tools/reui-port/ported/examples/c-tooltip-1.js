// Ported from ReUI's c-tooltip-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "w-fit"
	}, "Show Tooltip")), TooltipContent(el("p", {
		class: "text-sm"
	}, "Add to library")))));
}
