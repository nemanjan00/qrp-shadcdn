// Ported from ReUI's c-combobox-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, Field, FieldError, FieldLabel } from "@nemanjan00/qrp-shadcdn";
const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"];
export default function Pattern() {
	return Field({
		class: "max-w-xs",
		"data-invalid": "true"
	}, FieldLabel({
		for: "combobox-framework-invalid"
	}, "Framework"), Combobox({
		items: frameworks
	}, ComboboxInput({
		id: "combobox-framework-invalid",
		placeholder: "Select a framework",
		"aria-invalid": "true"
	}), ComboboxContent(ComboboxEmpty("No items found."), ComboboxList(item => ComboboxItem({
		value: item
	}, item)))), FieldError({
		errors: [{
			message: "This field is required."
		}]
	}));
}
