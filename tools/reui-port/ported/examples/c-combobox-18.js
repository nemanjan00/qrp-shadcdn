// Ported from ReUI's c-combobox-18 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// Base UI's bare Combobox.Trigger is a plain button marked as the trigger
// (data-combobox-trigger); it shows only while nothing is selected.
import { el, state, when } from "@nemanjan00/qrp";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, Field } from "@nemanjan00/qrp-shadcdn";
import { ChevronsUpDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"];

export default function Pattern() {
	const s = state({
		value: null
	});

	return Field({
		class: "max-w-xs"
	}, Combobox({
		value: [s, "value"],
		items: frameworks
	}, ComboboxInput({
		placeholder: "Select framework",
		showTrigger: false,
		showClear: true
	}, when(() => !s.value, () => el("button", {
		type: "button",
		tabindex: "-1",
		"aria-haspopup": "listbox",
		"data-slot": "combobox-trigger",
		"data-combobox-trigger": ""
	}, lucideIcon("chevrons-up-down", ChevronsUpDown, {
		class: "text-muted-foreground pointer-events-none size-4"
	})))), ComboboxContent(ComboboxEmpty("No items found."), ComboboxList((item) => ComboboxItem({
		value: item
	}, item)))));
}
