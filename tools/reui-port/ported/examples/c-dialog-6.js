// Ported from ReUI's c-dialog-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Dialog(DialogTrigger({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Full Screen Fluid")), DialogContent({
		class: "flex max-h-[calc(100vh-3rem)] w-full max-w-[calc(100vw-3rem)] flex-col overflow-hidden p-0"
	}, DialogHeader({
		class: "bg-background sticky top-0 z-10 border-b px-6 py-4"
	}, DialogTitle("Full Screen Dialog"), DialogDescription("A fluid full-screen dialog with sticky header and footer.")), el("div", {
		class: "me-0.5 flex-1 [scrollbar-width:thin] [scrollbar-color:rgb(120_120_120/0.4)_transparent] overflow-auto px-6"
	}, el("div", {
		class: "space-y-4 text-sm"
	}, Array.from({
		length: 20
	}).map(() => el("p", {
		class: "text-muted-foreground leading-normal"
	}, "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.")))), DialogFooter({
		class: "bg-background border-t px-6 py-4"
	}, DialogClose({
		asChild: true
	}, Button({
		variant: "outline"
	}, "Close")), DialogClose({
		asChild: true
	}, Button("Save changes"))))));
}
