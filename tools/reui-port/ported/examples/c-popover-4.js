// Ported from ReUI's c-popover-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center gap-2"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "sm"
	}, "Start")), PopoverContent({
		align: "start",
		class: "w-auto"
	}, el("p", {}, "Aligned to start"))), Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "sm"
	}, "Center")), PopoverContent({
		align: "center",
		class: "w-auto"
	}, el("p", {}, "Aligned to center"))), Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "sm"
	}, "End")), PopoverContent({
		align: "end",
		class: "w-auto"
	}, el("p", {}, "Aligned to end"))));
}
