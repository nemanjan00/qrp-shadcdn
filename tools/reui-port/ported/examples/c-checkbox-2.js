// Ported from ReUI's c-checkbox-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Checkbox, Field, FieldLabel } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Field({
		orientation: "horizontal",
		"data-disabled": "true",
		class: "w-auto"
	}, Checkbox({
		id: "disabled-2",
		disabled: true,
		defaultChecked: true
	}), FieldLabel({
		for: "disabled-2"
	}, "Disabled checkbox"));
}
