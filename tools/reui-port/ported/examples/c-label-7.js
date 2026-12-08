// Ported from ReUI's c-label-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, Input, Label, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Info } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Field({
		class: "w-full max-w-xs"
	}, Label({
		for: "label-tooltip",
		class: "gap-1"
	}, "API Key", TooltipProvider(Tooltip(TooltipTrigger({
		// No asChild in the source: Radix renders its own <button> around the span.
		asChild: false,
		class: "inline-flex items-center"
	}, el("span", {
		class: "text-muted-foreground inline-flex cursor-help"
	}, lucideIcon("info", Info, {
		class: "size-3.5"
	}))), TooltipContent(el("p", {}, "Your API key can be found in the developer settings."))))), Input({
		id: "label-tooltip",
		placeholder: "sk_live_...",
		class: "font-mono"
	}));
}
