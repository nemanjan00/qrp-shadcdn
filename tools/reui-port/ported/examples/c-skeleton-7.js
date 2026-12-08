// Ported from ReUI's c-skeleton-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Separator, Skeleton } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, el("div", {
		class: "flex flex-col"
	}, el("div", {
		class: "flex items-center justify-between pb-4"
	}, Skeleton({
		class: "h-5 w-28"
	}), Skeleton({
		class: "h-8 w-20 rounded-md"
	})), Separator({
		class: "opacity-60"
	}), Array.from({
		length: 3
	}).map(() => el("div", {
		class: "border-border/60 flex items-center gap-3 border-b py-3 last:border-b-0"
	}, Skeleton({
		class: "size-9 shrink-0 rounded-full"
	}), el("div", {
		class: "flex flex-1 flex-col gap-1.5"
	}, Skeleton({
		class: "h-3.5 w-32"
	}), Skeleton({
		class: "h-3 w-48"
	})), Skeleton({
		class: "h-7 w-16 rounded-md"
	})))));
}
