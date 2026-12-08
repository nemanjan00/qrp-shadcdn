// Ported from ReUI's c-select-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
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
	value: "grapes"
}, {
	label: "Pineapple",
	value: "pineapple"
}];
// radix-vega's SelectContent defaults to position "item-aligned"; qrp-shadcdn's to "popper".
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, Select(SelectTrigger(SelectValue({
		placeholder: "Select a fruit"
	})), SelectContent({
		position: "item-aligned"
	}, SelectGroup(items.map(item => SelectItem({
		value: item.value
	}, item.label))))));
}
