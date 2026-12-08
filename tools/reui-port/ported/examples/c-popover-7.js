// Ported from ReUI's c-popover-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { Sparkles as LucideSparkles } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "gap-2"
	}, lucideIcon("sparkles", LucideSparkles, {}), "AI Assistant")), PopoverContent({
		class: "w-80 gap-0 overflow-hidden p-0",
		align: "center"
	}, el("div", {
		class: "bg-primary/5 border-primary/10 border-b p-2"
	}, el("div", {
		class: "text-primary flex items-center gap-2 font-semibold"
	}, lucideIcon("sparkles", LucideSparkles, {
		class: "size-4"
	}), el("span", {}, "Smart Suggestions"))), el("div", {
		class: "space-y-3 p-2"
	}, el("p", {
		class: "text-muted-foreground leading-relaxed"
	}, "Our AI analyzes your workflow to provide tailored recommendations. It helps you automate repetitive tasks and optimizes your design process in real-time."), el("div", {
		class: "grid grid-cols-2 items-center gap-2"
	}, Button({
		size: "sm"
	}, "Enable AI"), Button({
		size: "sm",
		variant: "outline"
	}, "Learn more"))))));
}
