// Ported from ReUI's c-scroll-area-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { ScrollArea } from "@nemanjan00/qrp-shadcdn";
const tags = Array.from({
	length: 30
}).map((_, i, a) => `v1.2.0-beta.${a.length - i}`);
export default function Pattern() {
	return ScrollArea({
		class: "rounded-2xl h-72 w-48 border"
	}, el("div", {
		class: "p-4"
	}, el("h4", {
		class: "mb-4 text-sm leading-none font-medium"
	}, "Releases"), el("div", {
		class: "flex flex-col divide-y"
	}, tags.map(tag => el("div", {
		class: "py-2 text-sm"
	}, tag)))));
}
