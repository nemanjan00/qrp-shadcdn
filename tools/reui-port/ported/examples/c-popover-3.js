// Ported from ReUI's c-popover-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Field, FieldGroup, FieldLabel, Input, Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline"
	}, "Open Popover")), PopoverContent({
		class: "w-64",
		align: "start"
	}, PopoverHeader(PopoverTitle("Dimensions"), PopoverDescription("Set the dimensions for the layer.")), FieldGroup({
		class: "gap-2"
	}, Field({
		orientation: "horizontal"
	}, FieldLabel({
		for: "width",
		class: "w-1/2"
	}, "Width"), Input({
		id: "width",
		defaultValue: "100%"
	})), Field({
		orientation: "horizontal"
	}, FieldLabel({
		for: "height",
		class: "w-1/2"
	}, "Height"), Input({
		id: "height",
		defaultValue: "25px"
	}))))));
}
