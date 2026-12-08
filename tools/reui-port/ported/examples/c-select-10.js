// Ported from ReUI's c-select-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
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
}, {
	label: "Grapes",
	value: "grapes",
	disabled: true
}, {
	label: "Pineapple",
	value: "pineapple"
}];
export default function Pattern() {
	return Field({
		class: "max-w-xs",
		"data-disabled": "true"
	}, Select({
		disabled: true
	}, SelectTrigger(SelectValue({
		placeholder: "Select a fruit"
	})), SelectContent({
		position: "popper"
	}, SelectGroup(items.map(item => SelectItem({
		value: item.value,
		disabled: item.disabled
	}, item.label))))));
}
