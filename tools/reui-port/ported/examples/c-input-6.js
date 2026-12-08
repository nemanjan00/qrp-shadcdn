// Ported from ReUI's c-input-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, Input } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		value: ""
	});
	const maxLength = 50;
	return Field({
		class: "max-w-xs"
	}, el("div", {
		class: "flex items-center justify-between"
	}, FieldLabel({
		for: "bio"
	}, "Description"), el("span", {
		class: "text-muted-foreground text-xs"
	}, () => s.value.length, "/", maxLength)), Input({
		id: "bio",
		maxlength: maxLength,
		value: () => s.value,
		oninput: e => s.value = e.target.value,
		placeholder: "Description of your project"
	}));
}
