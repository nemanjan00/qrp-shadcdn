// Ported from ReUI's c-select-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
const statuses = [{
	value: "1",
	label: "In Progress",
	variant: "warning-outline"
}, {
	value: "2",
	label: "Completed",
	variant: "success-outline"
}, {
	value: "3",
	label: "Pending",
	variant: "info-outline"
}, {
	value: "4",
	label: "Cancelled",
	variant: "primary-outline"
}, {
	value: "5",
	label: "Rejected",
	variant: "destructive-outline"
}];
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, Select({
		defaultValue: statuses[2].value
	}, SelectTrigger({
		class: "w-[200px]"
	}, el("span", {
		class: "flex items-center gap-2"
	}, "Status:", SelectValue({
		placeholder: "Select status"
	}))), SelectContent({
		position: "popper"
	}, statuses.map(status => SelectItem({
		value: status.value
	}, Badge({
		variant: status.variant
	}, status.label))))));
}
