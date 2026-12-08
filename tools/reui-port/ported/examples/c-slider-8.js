// Ported from ReUI's c-slider-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Label, Slider } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		temperature: 4500
	});
	const getLabel = temp => {
		if (temp <= 3000) return "Warm";
		if (temp <= 4500) return "Neutral";
		if (temp <= 5500) return "Daylight";
		return "Cool";
	};
	return el("div", {
		class: "mx-auto grid w-full max-w-sm gap-4"
	}, el("div", {
		class: "flex items-center justify-between"
	}, Label({
		class: "text-sm font-medium"
	}, "Color Temperature"), el("span", {
		class: "text-muted-foreground text-xs font-medium tabular-nums"
	}, () => s.temperature, "K · ", () => getLabel(s.temperature))), el("div", {
		class: "h-2 rounded-full",
		style: {
			background: "linear-gradient(to right, #ff8a2b, #ffd4a3, #fff5e6, #e8f0ff, #a3c9ff)"
		}
	}), Slider({
		value: [s, "temperature"],
		min: 2700,
		max: 6500,
		step: 100
	}));
}
