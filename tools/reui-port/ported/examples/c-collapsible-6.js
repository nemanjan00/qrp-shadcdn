// Ported from ReUI's c-collapsible-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@nemanjan00/qrp-shadcdn";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { ChevronRight as LucideChevronRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "h-54 w-full max-w-xs"
	}, Frame({
		stacked: true,
		dense: true,
		spacing: "sm",
		class: "w-full"
	}, Collapsible({
		defaultOpen: true
	}, CollapsibleTrigger({
		as: "button",
		class: "flex w-full"
	}, FrameHeader({
		class: "flex grow flex-row items-center justify-between gap-2"
	}, FrameTitle({
		class: "text-sm font-medium"
	}, "Deployment successful"), lucideIcon("chevron-right", LucideChevronRight, {
		"aria-hidden": "true",
		class: "text-muted-foreground size-4 transition-transform in-aria-expanded:rotate-90"
	}))), CollapsibleContent(FramePanel(el("p", {
		class: "text-muted-foreground text-xs leading-relaxed"
	}, "Updated the core authentication logic and fixed a minor bug in the login flow. Improved session handling for better performance."))))));
}
