// Ported from ReUI's c-checkbox-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Checkbox, Field, FieldLabel } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Field({
		orientation: "horizontal",
		class: "w-auto",
		"data-invalid": "true"
	}, Checkbox({
		id: "invalid",
		"aria-invalid": true
	}), FieldLabel({
		for: "invalid"
	}, "Invalid checkbox"));
}
