// Ported from ReUI's c-progress-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, onDispose, state } from "@nemanjan00/qrp";
import { Progress } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		progress: 45
	});
	const timer = setTimeout(() => {
		s.progress = 75;
	}, 500);

	onDispose(() => clearTimeout(timer));

	return el("div", {
		class: "mx-auto flex w-full max-w-xs flex-col gap-6"
	}, Progress({
		value: () => s.progress,
		class: "**:data-[slot=progress-indicator]:bg-green-500"
	}), Progress({
		value: () => s.progress,
		class: "**:data-[slot=progress-indicator]:bg-yellow-500"
	}), Progress({
		value: () => s.progress,
		class: "**:data-[slot=progress-indicator]:bg-fuchsia-500"
	}), Progress({
		value: () => s.progress,
		class: "**:data-[slot=progress-indicator]:bg-indigo-500"
	}), Progress({
		value: () => s.progress,
		class: "**:data-[slot=progress-indicator]:bg-violet-500"
	}));
}
