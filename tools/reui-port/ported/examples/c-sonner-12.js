// Ported from ReUI's c-sonner-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
import { Info as LucideInfo } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const showToast = () => {
		toast.custom(() => el("div", {
			class: "bg-popover text-popover-foreground border-border rounded-md flex w-[356px] items-start gap-3 border border-l-4 border-l-blue-500 p-4 shadow-lg"
		}, el("div", {
			class: "text-blue-500"
		}, lucideIcon("info", LucideInfo, {
			class: "size-5 shrink-0",
			"aria-hidden": "true"
		})), el("div", {
			class: "flex flex-1 flex-col gap-1"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "New Version Available"), el("p", {
			class: "text-muted-foreground text-sm"
		}, "v2.4.0 includes performance improvements and bug fixes."), el("div", {
			class: "mt-2 flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			onclick: () => toast.dismiss()
		}, "Later"), Button({
			size: "xs",
			onclick: () => toast.dismiss()
		}, "Update Now")))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "Accent Border Toast"));
}
