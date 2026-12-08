// Ported from ReUI's c-file-type-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
/* None of these is in the built-in table. Each color keeps the white label
   text at 4.5:1 or better: 700 for teal and orange, 600 for indigo and rose. */
const FORMATS = [{
	type: "dwg",
	name: "AutoCAD drawing",
	className: "text-teal-700"
}, {
	type: "stl",
	name: "3D print mesh",
	className: "text-indigo-600"
}, {
	type: "blend",
	name: "Blender scene",
	className: "text-orange-700"
}, {
	type: "step",
	name: "CAD exchange",
	className: "text-rose-600"
}];
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-md flex-col gap-6"
	}, el("figure", {
		class: "flex flex-col gap-3"
	}, el("ul", {
		class: "flex flex-wrap gap-3"
	}, FORMATS.map(format => el("li", {}, FileType({
		type: format.type
	})))), el("figcaption", {
		class: "text-muted-foreground text-sm text-pretty"
	}, "An extension outside the built-in table renders on a neutral page, labeled with the extension itself.")), el("figure", {
		class: "@container flex flex-col gap-3"
	}, el("ul", {
		class: "grid gap-3 @[22rem]:grid-cols-2"
	}, FORMATS.map(format => el("li", {
		class: "flex min-w-0 items-center gap-3"
	}, FileType({
		type: format.type,
		class: format.className
	}), el("div", {
		class: "flex min-w-0 flex-col"
	}, el("span", {
		class: "truncate text-sm font-medium"
	}, format.name), el("code", {
		class: "text-muted-foreground truncate font-mono text-xs"
	}, format.className))))), el("figcaption", {
		class: "text-muted-foreground text-sm text-pretty"
	}, "One ", el("code", {
		class: "font-mono"
	}, "text-*"), " class recolors any type, and the label stays white.")));
}
