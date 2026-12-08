// Ported from ReUI's c-slider-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Label, Slider } from "@nemanjan00/qrp-shadcdn";
const emojis = ["😡", "🙁", "😐", "🙂", "😍"];
const labels = ["Awful", "Poor", "Okay", "Good", "Amazing"];
export default function Pattern() {
	const s = state({
		value: 3
	});
	return el("div", {
		class: "mx-auto grid w-full max-w-sm gap-3"
	}, Label({
		class: "text-sm font-medium"
	}, "Rate your experience"), el("div", {
		class: "flex items-center gap-3"
	}, Slider({
		value: [s, "value"],
		min: 1,
		max: 5,
		step: 1
	}), el("span", {
		class: "text-2xl",
		"aria-hidden": "true"
	}, () => emojis[s.value - 1])), el("span", {
		class: "text-muted-foreground text-center text-xs font-medium"
	}, () => labels[s.value - 1]));
}
