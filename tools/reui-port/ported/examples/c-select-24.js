// Ported from ReUI's c-select-24 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
const frontend = [{
	label: "React",
	value: "react"
}, {
	label: "Vue",
	value: "vue"
}, {
	label: "Angular",
	value: "angular"
}];
const backend = [{
	label: "Node.js",
	value: "nodejs"
}, {
	label: "Python",
	value: "python"
}, {
	label: "Go",
	value: "go"
}];
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, Select(SelectTrigger(SelectValue({
		placeholder: "Select a framework"
	})), SelectContent({
		position: "popper"
	}, SelectGroup(SelectLabel("Frontend"), frontend.map(item => SelectItem({
		value: item.value
	}, item.label))), SelectSeparator(), SelectGroup(SelectLabel("Backend"), backend.map(item => SelectItem({
		value: item.value
	}, item.label))))));
}
