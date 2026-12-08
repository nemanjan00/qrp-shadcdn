// Ported from ReUI's c-popover-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
const sides = ["top", "right", "bottom", "left"];
export default function Pattern() {
	return el("div", {
		class: "grid grid-cols-2 gap-2"
	}, sides.map(side => Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "w-full capitalize"
	}, side.replace("-", " "))), PopoverContent({
		side: side,
		class: "w-40"
	}, el("p", {}, "Popover on ", side.replace("-", " "))))));
}
