// Ported from ReUI's c-skeleton-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Skeleton } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-lg flex-col gap-4"
	}, el("div", {
		class: "flex gap-4 border-b pb-2"
	}, Skeleton({
		class: "h-4 flex-1"
	}), Skeleton({
		class: "h-4 w-24"
	}), Skeleton({
		class: "h-4 w-20"
	})), Array.from({
		length: 4
	}).map(() => el("div", {
		class: "flex gap-4"
	}, Skeleton({
		class: "h-4 flex-1"
	}), Skeleton({
		class: "h-4 w-24"
	}), Skeleton({
		class: "h-4 w-20"
	}))));
}
