// Ported from ReUI's c-radio-group-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, FieldLabel, RadioGroup, RadioGroupItem } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return RadioGroup({
		defaultValue: "email",
		class: "w-fit"
	}, Field({
		orientation: "horizontal",
		"data-invalid": "true"
	}, RadioGroupItem({
		value: "email",
		id: "invalid-r1",
		"aria-invalid": true
	}), FieldLabel({
		for: "invalid-r1"
	}, "Email only")), Field({
		orientation: "horizontal",
		"data-invalid": "true"
	}, RadioGroupItem({
		value: "sms",
		id: "invalid-r2",
		"aria-invalid": true
	}), FieldLabel({
		for: "invalid-r2"
	}, "SMS only")));
}
