// Ported from ReUI's c-label-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, Label, Textarea } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		length: 0
	});
	return Field({
		class: "w-full max-w-xs"
	}, Label({
		for: "label-counter",
		class: "justify-between"
	}, "Bio", el("span", {
		class: "text-muted-foreground"
	}, () => s.length, "/200")), Textarea({
		id: "label-counter",
		placeholder: "Tell us about yourself…",
		maxlength: 200,
		oninput: e => s.length = e.target.value.length
	}));
}
