// Ported from ReUI's c-input-29 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Field, FieldLabel, Input } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		value: 50
	});
	return Field({
		class: "w-full max-w-xs"
	}, el("div", {
		class: "flex items-center justify-between"
	}, FieldLabel({
		for: "range-slider"
	}, "Volume"), el("span", {
		class: "text-muted-foreground text-xs font-medium"
	}, () => s.value)), Input({
		id: "range-slider",
		type: "range",
		min: "0",
		max: "100",
		value: () => s.value,
		oninput: e => s.value = parseInt(e.target.value),
		class: "bg-muted accent-primary h-2 cursor-pointer appearance-none"
	}));
}
