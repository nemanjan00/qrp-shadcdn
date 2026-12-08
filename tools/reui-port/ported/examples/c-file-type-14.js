// Ported from ReUI's c-file-type-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
const BADGES = [{
	type: "pdf",
	name: "Pill",
	className: "rounded-full"
}, {
	type: "docx",
	name: "Outline",
	className: "bg-background ring-1 ring-current ring-inset *:text-current"
}, {
	type: "xlsx",
	name: "Inverted",
	className: "bg-foreground *:text-background"
}, {
	type: "json",
	name: "Monospace",
	className: "font-mono font-semibold"
}, {
	type: "docx",
	name: "Custom text",
	label: "DRAFT",
	className: "bg-amber-400 *:text-amber-950"
}, {
	type: "pdf",
	name: "Larger",
	label: "NEW",
	className: "text-[length:30cqw] font-bold tracking-wide"
}];
export default function Pattern() {
	return el("ul", {
		class: "mx-auto grid w-full max-w-md gap-4"
	}, BADGES.map(badge => el("li", {
		class: "flex min-w-0 items-center gap-3"
	}, FileType({
		type: badge.type,
		label: badge.label,
		labelClassName: badge.className
	}), el("div", {
		class: "flex min-w-0 flex-col"
	}, el("span", {
		class: "truncate text-sm font-medium"
	}, badge.name), el("code", {
		class: "text-muted-foreground truncate font-mono text-xs"
	}, badge.className)))));
}
