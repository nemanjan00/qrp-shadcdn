// Ported from ReUI's c-select-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, FieldError, FieldLabel, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
const items = [{
	label: "Select a fruit",
	value: null
}, {
	label: "Apple",
	value: "apple"
}, {
	label: "Banana",
	value: "banana"
}, {
	label: "Blueberry",
	value: "blueberry"
}];
export default function Pattern() {
	return Field({
		class: "max-w-xs",
		"data-invalid": "true"
	}, FieldLabel({
		for: "select-fruit-invalid"
	}, "Favorite Fruit"), Select(SelectTrigger({
		id: "select-fruit-invalid",
		"aria-invalid": "true"
	}, SelectValue({
		placeholder: "Select a fruit"
	})), SelectContent({
		position: "popper"
	}, SelectGroup(items.map(item => SelectItem({
		value: item.value
	}, item.label))))), FieldError({
		errors: [{
			message: "Please select a valid fruit."
		}]
	}));
}
