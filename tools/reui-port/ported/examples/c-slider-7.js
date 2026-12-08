// Ported from ReUI's c-slider-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Input, Label, Slider } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		value: 50
	});
	return el("div", {
		class: "mx-auto grid w-full max-w-sm gap-4"
	}, el("div", {
		class: "flex items-center justify-between"
	}, Label({
		for: "slider-input",
		class: "text-sm font-medium"
	}, "Opacity"), el("div", {
		class: "flex items-center gap-1.5"
	}, Input({
		id: "slider-input",
		type: "number",
		value: () => s.value,
		oninput: e => {
			const v = Number(e.target.value);
			if (v >= 0 && v <= 100) s.value = v;
		},
		min: 0,
		max: 100,
		class: "h-8 w-16 text-center text-sm tabular-nums"
	}), el("span", {
		class: "text-muted-foreground text-xs"
	}, "%"))), Slider({
		value: [s, "value"],
		max: 100,
		step: 1
	}));
}
