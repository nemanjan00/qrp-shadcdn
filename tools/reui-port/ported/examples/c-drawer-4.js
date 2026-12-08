// Ported from ReUI's c-drawer-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Drawer({
		direction: "top"
	}, DrawerTrigger({ asChild: true }, Button({
		variant: "outline"
	}, "Top Drawer")), DrawerContent({
		class: "max-h-[80vh]"
	}, DrawerHeader(DrawerTitle("Move Goal"), DrawerDescription("Set your daily activity goal.")), el("div", {
		class: "no-scrollbar overflow-y-auto px-4"
	}, Array.from({
		length: 10
	}).map(() => el("p", {
		class: "mb-4 leading-normal"
	}, "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum."))), DrawerFooter(Button("Submit"), DrawerClose({ asChild: true }, Button({
		variant: "outline"
	}, "Cancel"))))));
}
