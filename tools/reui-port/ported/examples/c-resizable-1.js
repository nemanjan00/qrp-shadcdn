// Ported from ReUI's c-resizable-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// react-resizable-panels v4 (ReUI's build) reads a bare number as pixels, so the sizes are "Npx" here.
import { el } from "@nemanjan00/qrp";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-lg"
	}, ResizablePanelGroup({
		orientation: "vertical",
		class: "rounded-2xl min-h-[300px] border"
	}, ResizablePanel({
		defaultSize: "25px"
	}, el("div", {
		class: "flex h-full items-center justify-center p-6"
	}, el("span", {
		class: "text-sm font-semibold"
	}, "Header"))), ResizableHandle(), ResizablePanel({
		defaultSize: "75px"
	}, el("div", {
		class: "flex h-full items-center justify-center p-6"
	}, el("span", {
		class: "text-sm font-semibold"
	}, "Content")))));
}
