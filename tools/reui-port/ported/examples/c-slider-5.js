// Ported from ReUI's c-slider-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Label, Slider } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		value: [0.3, 0.7]
	});
	return el("div", {
		class: "mx-auto grid w-full max-w-sm gap-4"
	}, el("div", {
		class: "flex items-center justify-between gap-2"
	}, Label({
		for: "slider-controlled",
		class: "text-sm font-medium"
	}, "Controlled Range"), el("span", {
		class: "text-secondary-foreground text-xs font-semibold"
	}, () => s.value[0]?.toFixed(1), " – ", () => s.value[1]?.toFixed(1))), Slider({
		id: "slider-controlled",
		value: [s, "value"],
		min: 0,
		max: 1,
		step: 0.1
	}));
}
