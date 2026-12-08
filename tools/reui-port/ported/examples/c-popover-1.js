// Ported from ReUI's c-popover-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "w-fit"
	}, "Open Popover")), PopoverContent({
		align: "start",
		class: "px-3 py-2"
	}, PopoverHeader(PopoverTitle("Dimensions"), PopoverDescription("Set the dimensions for the layer.")))));
}
