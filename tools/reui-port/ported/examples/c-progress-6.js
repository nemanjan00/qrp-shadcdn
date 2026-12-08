// Ported from ReUI's c-progress-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Progress, Slider } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		value: 50
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-xs flex-col gap-6"
	}, Progress({
		value: () => s.value
	}), Slider({
		value: () => [s.value],
		onValueChange: value => {
			s.value = Array.isArray(value) ? value[0] : value;
		},
		min: 0,
		max: 100,
		step: 1
	}));
}
