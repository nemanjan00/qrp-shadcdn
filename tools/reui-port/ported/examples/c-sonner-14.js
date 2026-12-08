// Ported from ReUI's c-sonner-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Separator, toast } from "@nemanjan00/qrp-shadcdn";
import { X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const showToast = () => {
		toast.custom(() => el("div", {
			class: "bg-invert text-invert-foreground rounded-md flex w-[356px] flex-col gap-3 border border-transparent p-4 shadow-lg"
		}, el("div", {
			class: "flex items-start gap-3"
		}, el("div", {
			class: "flex size-6 shrink-0 items-center justify-center rounded-full bg-red-500 text-white"
		}, lucideIcon("x", LucideX, {
			class: "size-3.5"
		})), el("div", {
			class: "flex flex-1 flex-col gap-1"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "Build Failed"), el("p", {
			class: "text-invert-foreground/70 text-sm"
		}, "Compilation error in 2 files. Fix errors before deploying."))), Separator({
			class: "bg-border/10"
		}), el("div", {
			class: "text-invert-foreground/60 space-y-1 font-mono text-xs"
		}, el("p", {}, "src/api/auth.ts:42 — TypeError: undefined is not a function"), el("p", {}, "src/utils/parse.ts:18 — SyntaxError: Unexpected token")), el("div", {
			class: "flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			class: "bg-background/10 border-border/10 text-invert-foreground flex-1",
			onclick: () => toast.dismiss()
		}, "View Logs"), Button({
			size: "xs",
			class: "flex-1 border-red-800 bg-red-500 text-white hover:border-red-900 hover:bg-red-600",
			onclick: () => toast.dismiss()
		}, "Retry Build"))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "Invert Error Toast"));
}
