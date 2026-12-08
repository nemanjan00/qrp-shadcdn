// Ported from ReUI's c-sheet-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@nemanjan00/qrp-shadcdn";
const sides = ["top", "right", "bottom", "left"];
export default function Pattern() {
	return el("div", {
		class: "flex flex-wrap items-center justify-center gap-2"
	}, sides.map(side => Sheet(SheetTrigger({
		render: Button({
			variant: "outline",
			class: "capitalize"
		})
	}, side), SheetContent({
		side: side,
		class: "data-[side=bottom]:max-h-[50vh] data-[side=top]:max-h-[50vh]"
	}, SheetHeader(SheetTitle("Sheet Side: ", side), SheetDescription("This sheet opens from the ", side, " side of the screen.")), el("div", {
		class: "text-muted-foreground p-4 text-sm"
	}, Array.from({
		length: 5
	}).map(() => el("p", {
		class: "mb-2"
	}, "Lorem ipsum dolor sit amet, consectetur adipiscing elit."))), SheetFooter(SheetClose({
		render: Button({
			variant: "outline"
		})
	}, "Close"))))));
}
