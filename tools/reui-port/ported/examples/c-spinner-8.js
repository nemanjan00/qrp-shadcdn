// Ported from ReUI's c-spinner-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, Spinner } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Card({
		class: "min-h-[200px] w-full max-w-xs"
	}, CardContent({
		class: "flex grow flex-col items-center justify-center gap-4"
	}, Spinner({
		class: "size-4 opacity-50"
	}), el("div", {
		class: "flex flex-col items-center gap-1"
	}, el("p", {
		class: "text-sm font-medium"
	}, "Setting up your workspace"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "This may take a few seconds..."))));
}
