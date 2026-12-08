// Ported from ReUI's c-skeleton-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardHeader, Skeleton } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto grid w-full max-w-lg grid-cols-3 gap-4"
	}, Array.from({
		length: 3
	}).map(() => Card(CardHeader({
		class: "pb-2"
	}, Skeleton({
		class: "h-3 w-16"
	})), CardContent({
		class: "space-y-2"
	}, Skeleton({
		class: "h-7 w-24"
	}), Skeleton({
		class: "h-3 w-20"
	})))));
}
