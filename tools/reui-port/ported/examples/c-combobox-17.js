// Ported from ReUI's c-combobox-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Field, FieldLabel, toast } from "@nemanjan00/qrp-shadcdn";
const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"];
export default function Pattern() {
	const s = state({
		open: false
	});
	return Dialog({
		open: () => s.open,
		onOpenChange: value => {
			s.open = value;
		},
		modal: false
	}, DialogTrigger({
		asChild: true
	}, Button({
		class: "w-full max-w-xs"
	}, "Open Dialog")), DialogContent({
		class: "sm:max-w-sm"
	}, DialogHeader(DialogTitle("Select Framework"), DialogDescription("Choose your preferred framework from the list below.")), Field({
		class: "pt-4"
	}, FieldLabel({
		for: "framework-dialog",
		class: "sr-only"
	}, "Framework"), Combobox({
		items: frameworks
	}, ComboboxInput({
		id: "framework-dialog",
		placeholder: "Select a framework"
	}), ComboboxContent(ComboboxEmpty("No items found."), ComboboxList(item => ComboboxItem({
		value: item
	}, item))))), DialogFooter({
		class: "pt-4"
	}, Button({
		type: "button",
		variant: "outline",
		onclick: () => {
			s.open = false;
		}
	}, "Cancel"), Button({
		type: "button",
		onclick: () => {
			toast("Framework selected.");
			s.open = false;
		}
	}, "Confirm"))));
}
