// Ported from ReUI's c-resizable-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// react-resizable-panels v4 (ReUI's build) reads a bare number as pixels, so the sizes are "Npx" here.
import { el, state } from "@nemanjan00/qrp";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	const s = state({
		sizes: {
			left: 30,
			right: 70
		}
	});
	return el("div", {
		class: "mx-auto w-full max-w-lg"
	}, ResizablePanelGroup({
		orientation: "horizontal",
		class: "rounded-2xl min-h-[200px] border",
		onLayoutChange: layout => {
			s.sizes = layout;
		}
	}, ResizablePanel({
		id: "left",
		defaultSize: "30px",
		minSize: "20px"
	}, el("div", {
		class: "flex h-full flex-col items-center justify-center gap-2 p-6"
	}, el("span", {
		class: "text-sm font-semibold"
	}, () => Math.round(s.sizes.left ?? 30), "%"))), ResizableHandle({
		withHandle: true
	}), ResizablePanel({
		id: "right",
		defaultSize: "70px",
		minSize: "30px"
	}, el("div", {
		class: "flex h-full flex-col items-center justify-center gap-2 p-6"
	}, el("span", {
		class: "text-sm font-semibold"
	}, () => Math.round(s.sizes.right ?? 70), "%")))));
}
