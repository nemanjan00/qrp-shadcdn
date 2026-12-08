// Ported from ReUI's c-sheet-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ScrollArea, Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Sheet(SheetTrigger({
		render: Button({
			variant: "outline"
		})
	}, "Scrollable Sheet"), SheetContent({
		class: "flex flex-col gap-0 space-y-0"
	}, SheetHeader(SheetTitle("Scrollable Content"), SheetDescription("Description of the scrollable content.")), ScrollArea({
		class: "min-h-0 flex-1"
	}, el("div", {
		class: "space-y-4 px-4"
	}, Array.from({
		length: 20
	}).map(() => el("p", {
		class: "text-muted-foreground text-sm"
	}, "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.")))), SheetFooter(Button({
		type: "submit"
	}, "Save changes"), SheetClose({
		render: Button({
			variant: "outline"
		})
	}, "Cancel")))));
}
