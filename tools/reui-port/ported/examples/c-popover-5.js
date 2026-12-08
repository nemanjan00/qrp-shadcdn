// Ported from ReUI's c-popover-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Dialog(DialogTrigger({ asChild: true }, Button({
		variant: "outline"
	}, "Open Dialog")), DialogContent({
		class: "p-4"
	}, DialogHeader(DialogTitle("Popover Example"), DialogDescription("Click the button below to see the popover.")), Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "w-fit"
	}, "Open Popover")), PopoverContent({
		align: "start",
		class: "w-auto"
	}, PopoverHeader(PopoverTitle("Popover in Dialog"), PopoverDescription("This popover appears inside a dialog. Click the button to open it.")))))));
}
