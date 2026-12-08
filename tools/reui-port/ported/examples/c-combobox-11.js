// Ported from ReUI's c-combobox-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, Field, FieldLabel, toast } from "@nemanjan00/qrp-shadcdn";
const frameworks = ["Next.js", "SvelteKit", "Nuxt.js", "Remix", "Astro"];
export default function Pattern() {
	const handleSubmit = event => {
		event.preventDefault();
		const formData = new FormData(event.target);
		const framework = formData.get("framework");
		toast(`You selected ${framework} as your framework.`);
	};
	return el("form", {
		id: "form-with-combobox",
		onsubmit: handleSubmit,
		class: "w-full max-w-xs space-y-4"
	}, Field(FieldLabel({
		for: "framework"
	}, "Framework"), Combobox({
		items: frameworks
	}, ComboboxInput({
		id: "framework",
		name: "framework",
		placeholder: "Select a framework",
		required: true
	}), ComboboxContent(ComboboxEmpty("No items found."), ComboboxList(item => ComboboxItem({
		value: item
	}, item))))), Button({
		type: "submit",
		form: "form-with-combobox",
		class: "w-full"
	}, "Submit"));
}
