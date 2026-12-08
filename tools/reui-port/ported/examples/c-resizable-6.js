// Ported from ReUI's c-resizable-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// react-resizable-panels v4 (ReUI's build) reads a bare number as pixels, so the sizes are "Npx" here.
import { el } from "@nemanjan00/qrp";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return el("div", {
		class: "mx-auto w-full max-w-lg"
	}, ResizablePanelGroup({
		orientation: "horizontal",
		class: "rounded-2xl min-h-[200px] border"
	}, ResizablePanel({
		defaultSize: "30px"
	}, el("div", {
		class: "flex h-full items-center justify-center p-6"
	}, el("span", {
		class: "text-sm font-semibold"
	}, "Sidebar"))), ResizableHandle({
		class: "before:bg-muted-foreground/20 hover:before:bg-muted-foreground/40 active:before:bg-primary before:pointer-events-none before:absolute before:top-1/2 before:left-1/2 before:z-10 before:h-8 before:w-1 before:-translate-x-1/2 before:-translate-y-1/2 before:scale-y-75 before:rounded-full before:transition-all before:duration-300 before:ease-[cubic-bezier(0.32,0.72,0,1)] hover:before:scale-y-100 active:before:h-14 active:before:w-1.5 active:before:scale-y-100"
	}), ResizablePanel({
		defaultSize: "70px"
	}, el("div", {
		class: "flex h-full items-center justify-center p-6"
	}, el("span", {
		class: "text-sm font-semibold"
	}, "Content")))));
}
