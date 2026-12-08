// Ported from ReUI's c-skeleton-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardHeader, Separator, Skeleton } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-xs space-y-6"
	}, Card(CardHeader({
		class: "items-center gap-3"
	}, Skeleton({
		class: "size-20 rounded-full"
	}), Skeleton({
		class: "h-5 w-32"
	}), Skeleton({
		class: "h-3 w-48"
	})), CardContent({
		class: "flex justify-center gap-8"
	}, Array.from({
		length: 3
	}).map(() => el("div", {
		class: "flex flex-col items-center gap-1"
	}, Skeleton({
		class: "h-5 w-10"
	}), Skeleton({
		class: "h-3 w-14"
	}))))), Card(CardContent({
		class: "space-y-4 pt-4"
	}, Skeleton({
		class: "h-4 w-24"
	}), Separator(), Array.from({
		length: 4
	}).map(() => el("div", {
		class: "flex items-center justify-between"
	}, Skeleton({
		class: "h-3 w-20"
	}), Skeleton({
		class: "h-3 w-32"
	}))))));
}
