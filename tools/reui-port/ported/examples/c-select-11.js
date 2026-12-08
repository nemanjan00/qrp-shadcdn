// Ported from ReUI's c-select-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, Field, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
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
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, Dialog(DialogTrigger({
		asChild: true
	}, Button("Open Dialog")), DialogContent(DialogHeader(DialogTitle("Select Example"), DialogDescription("Use the select below to choose a fruit.")), Select(SelectTrigger({
		class: "w-full"
	}, SelectValue({
		placeholder: "Select a fruit"
	})), SelectContent({
		position: "popper"
	}, SelectGroup(items.map(item => SelectItem({
		value: item.value
	}, item.label))))))));
}
