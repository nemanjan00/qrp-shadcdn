// Ported from ReUI's c-radio-group-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, FieldLabel, RadioGroup, RadioGroupItem } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return RadioGroup({
		defaultValue: "comfortable",
		class: "w-fit"
	}, Field({
		orientation: "horizontal"
	}, RadioGroupItem({
		value: "default",
		id: "disabled-r1"
	}), FieldLabel({
		for: "disabled-r1"
	}, "Default")), Field({
		orientation: "horizontal",
		"data-disabled": "true"
	}, RadioGroupItem({
		value: "comfortable",
		disabled: true,
		id: "disabled-r2"
	}), FieldLabel({
		for: "disabled-r2"
	}, "Comfortable")), Field({
		orientation: "horizontal"
	}, RadioGroupItem({
		value: "compact",
		id: "disabled-r3"
	}), FieldLabel({
		for: "disabled-r3"
	}, "Compact")));
}
