// Ported from ReUI's c-label-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, Input, Label } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Field({
		"data-disabled": "true",
		class: "w-full max-w-xs"
	}, Label({
		for: "label-demo-disabled"
	}, "Disabled Field"), Input({
		id: "label-demo-disabled",
		placeholder: "Disabled input…",
		disabled: true
	}));
}
