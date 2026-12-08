// Ported from ReUI's c-tooltip-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
const sides = ["top", "right", "bottom", "left"];
export default function Pattern() {
	return TooltipProvider(el("div", {
		class: "grid max-w-xs grid-cols-2 gap-2"
	}, sides.map(side => Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "w-full"
	}, side.replace("-", " ")[0].toUpperCase() + side.replace("-", " ").slice(1))), TooltipContent({
		side: side
	}, el("p", {
		class: "text-sm"
	}, "Add to library"))))));
}
