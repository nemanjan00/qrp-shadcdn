// Ported from ReUI's c-menubar-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Menubar, MenubarCheckboxItem, MenubarContent, MenubarMenu, MenubarRadioGroup, MenubarRadioItem, MenubarTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		theme: "system"
	});
	return el("div", {
		class: "flex items-center justify-center"
	}, Menubar(MenubarMenu(MenubarTrigger("View"), MenubarContent({
		class: "w-64"
	}, MenubarCheckboxItem("Always Show Bookmarks Bar"), MenubarCheckboxItem({
		checked: true
	}, "Always Show Full URLs"))), MenubarMenu(MenubarTrigger("Theme"), MenubarContent(MenubarRadioGroup({
		value: () => s.theme,
		onValueChange: value => {
			s.theme = value;
		}
	}, MenubarRadioItem({
		value: "light"
	}, "Light"), MenubarRadioItem({
		value: "dark"
	}, "Dark"), MenubarRadioItem({
		value: "system"
	}, "System"))))));
}
