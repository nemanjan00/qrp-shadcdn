// Ported from ReUI's c-checkbox-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Checkbox, Field, FieldLabel } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Field({
		orientation: "horizontal",
		class: "w-auto"
	}, Checkbox({
		id: "indeterminate",
		// React's fixed `checked` (no onCheckedChange) is a thunk in qrp; a plain value only seeds the state.
		checked: () => "indeterminate"
	}), FieldLabel({
		for: "indeterminate"
	}, "Indeterminate state"));
}
