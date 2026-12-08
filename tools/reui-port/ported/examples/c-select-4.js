// Ported from ReUI's c-select-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
const items = Array.from({
	length: 100
}).map((_, i) => ({
	label: `Item ${i}`,
	value: `item-${i}`
}));
// radix-vega's SelectContent defaults to position "item-aligned"; qrp-shadcdn's to "popper".
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, Select(SelectTrigger(SelectValue({
		placeholder: "Select an item"
	})), SelectContent({
		position: "item-aligned"
	}, SelectGroup(items.map(item => SelectItem({
		value: item.value
	}, item.label))))));
}
