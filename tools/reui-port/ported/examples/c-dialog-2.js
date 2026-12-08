// Ported from ReUI's c-dialog-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Dialog(DialogTrigger({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Scrollable Content")), DialogContent(DialogHeader(DialogTitle("Scrollable Content"), DialogDescription("This is a dialog with scrollable content.")), el("div", {
		class: "-mx-4 px-4 no-scrollbar max-h-[70vh] overflow-y-auto"
	}, Array.from({
		length: 10
	}).map(() => el("p", {
		class: "mb-4 leading-normal"
	}, "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum."))))));
}
