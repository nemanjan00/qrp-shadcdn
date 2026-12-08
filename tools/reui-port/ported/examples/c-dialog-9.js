// Ported from ReUI's c-dialog-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Kbd } from "@nemanjan00/qrp-shadcdn";
const shortcuts = [{
	keys: ["⌘", "K"],
	action: "Search"
}, {
	keys: ["⌘", "B"],
	action: "Bold"
}, {
	keys: ["⌘", "I"],
	action: "Italic"
}, {
	keys: ["⌘", "S"],
	action: "Save"
}, {
	keys: ["⌘", "Z"],
	action: "Undo"
}, {
	keys: ["⌘", "⇧", "Z"],
	action: "Redo"
}, {
	keys: ["⌘", "N"],
	action: "New File"
}, {
	keys: ["⌘", "P"],
	action: "Quick Open"
}, {
	keys: ["⌘", "/"],
	action: "Toggle Comment"
}, {
	keys: ["⌘", "D"],
	action: "Duplicate Line"
}];
export default function Pattern() {
	const half = Math.ceil(shortcuts.length / 2);
	const leftColumn = shortcuts.slice(0, half);
	const rightColumn = shortcuts.slice(half);
	return el("div", {
		class: "flex items-center justify-center"
	}, Dialog(DialogTrigger({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Keyboard Shortcuts")), DialogContent({
		class: "sm:max-w-lg"
	}, DialogHeader(DialogTitle("Keyboard Shortcuts"), DialogDescription("Quick reference for commonly used keyboard shortcuts.")), el("div", {
		class: "grid grid-cols-2 gap-x-6 gap-y-3"
	}, [leftColumn, rightColumn].map(column => el("div", {
		class: "space-y-3"
	}, column.map(shortcut => el("div", {
		class: "flex items-center justify-between"
	}, el("span", {
		class: "text-muted-foreground text-sm"
	}, shortcut.action), el("div", {
		class: "flex gap-1"
	}, shortcut.keys.map(key => Kbd(key)))))))), DialogFooter(DialogClose({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Close"))))));
}
