// Ported from ReUI's c-frame-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// Base UI's CollapsibleTrigger renders its own <button> around the header;
// qrp-shadcdn's trigger adopts a lone element child (asChild), so the header
// goes in as a one-item array to get the wrapping button.
import { el } from "@nemanjan00/qrp";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@nemanjan00/qrp-shadcdn";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { ChevronRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Frame({
		class: "w-full",
		stacked: true
	}, Collapsible({
		defaultOpen: true,
		class: "group/collapsible"
	}, CollapsibleTrigger({
		class: "w-full"
	}, [FrameHeader({
		class: "flex grow flex-row items-center justify-between gap-2"
	}, FrameTitle("Start"), lucideIcon("chevron-right", ChevronRight, {
		class: "text-muted-foreground size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90"
	}))]), CollapsibleContent(FramePanel(el("p", {
		class: "text-muted-foreground text-sm"
	}, "Initialize run to answer a user question using uploaded files and the knowledge base; cite sources when relevant.")))));
}
