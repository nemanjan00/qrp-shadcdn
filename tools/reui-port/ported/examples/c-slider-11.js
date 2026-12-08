// Ported from ReUI's c-slider-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Label, Slider } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		value: 50
	});
	const min = 0;
	const max = 100;
	const percentage = () => (s.value - min) / (max - min) * 100;
	return el("div", {
		class: "mx-auto grid w-full max-w-sm gap-4"
	}, Label({
		class: "text-sm font-medium"
	}, "Volume"), el("div", {
		class: "relative pt-7"
	}, el("div", {
		class: "bg-foreground text-background absolute top-0 rounded px-2 py-0.5 text-xs font-semibold tabular-nums",
		style: {
			left: () => `${percentage()}%`,
			transform: "translateX(-50%)"
		}
	}, () => s.value, "%", el("div", {
		class: "bg-foreground absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45"
	})), Slider({
		value: [s, "value"],
		min: min,
		max: max,
		step: 1
	})));
}
