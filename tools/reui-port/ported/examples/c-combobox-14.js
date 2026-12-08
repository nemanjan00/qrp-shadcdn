// Ported from ReUI's c-combobox-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// The chips container is the popup's anchor on its own (no useComboboxAnchor ref);
// the chips are a keyed list() over the bound value.
import { list, state } from "@nemanjan00/qrp";
import { Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxContent, ComboboxEmpty, ComboboxItem, ComboboxList, Field, FieldError, FieldLabel } from "@nemanjan00/qrp-shadcdn";

const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"];

export default function Pattern() {
	const s = state({
		values: [frameworks[0], frameworks[1]]
	});

	return Field({
		class: "max-w-xs",
		"data-invalid": "true"
	}, FieldLabel({
		for: "combobox-multiple-invalid"
	}, "Frameworks"), Combobox({
		multiple: true,
		autoHighlight: true,
		items: frameworks,
		value: [s, "values"]
	}, ComboboxChips(list(() => s.values, (value) => value, (value) => ComboboxChip({ showRemove: true }, value)), ComboboxChipsInput({
		id: "combobox-multiple-invalid",
		placeholder: "Select frameworks...",
		"aria-invalid": "true"
	})), ComboboxContent(ComboboxEmpty("No items found."), ComboboxList((item) => ComboboxItem({
		value: item
	}, item)))), FieldError({
		errors: [{
			message: "This field is required."
		}]
	}));
}
