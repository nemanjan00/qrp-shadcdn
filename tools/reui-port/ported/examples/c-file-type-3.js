// Ported from ReUI's c-file-type-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
const sizes = [{
	size: "mini",
	px: 18
}, {
	size: "xs",
	px: 24
}, {
	size: "sm",
	px: 32
}, {
	size: "default",
	px: 40
}, {
	size: "lg",
	px: 48
}, {
	size: "xl",
	px: 56
}];
export default function Pattern() {
	// Every caption is 2 lines, so `items-end` lines up the icons' bottoms.
	return el("div", {
		class: "mx-auto flex w-fit items-end gap-6"
	}, sizes.map(({
		size,
		px
	}) => el("div", {
		class: "flex flex-col items-center gap-3"
	}, FileType({
		type: "pdf",
		size: size
	}), el("span", {
		class: "flex w-0 flex-col items-center text-xs whitespace-nowrap"
	}, el("span", {
		class: "font-medium"
	}, size), el("span", {
		class: "text-muted-foreground tabular-nums"
	}, px, "px")))));
}
