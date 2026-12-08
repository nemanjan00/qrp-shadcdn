// Ported from ReUI's c-sonner-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
import { Check as LucideCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const showToast = () => {
		toast.custom(() => el("div", {
			class: "bg-invert text-invert-foreground rounded-md flex w-[356px] items-start gap-3 border border-transparent p-4 shadow-lg"
		}, el("div", {
			class: "flex size-6 shrink-0 items-center justify-center rounded-full bg-green-500 text-white"
		}, lucideIcon("check", LucideCheck, {
			class: "size-3.5"
		})), el("div", {
			class: "flex flex-1 flex-col gap-1"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "Payment Successful"), el("p", {
			class: "text-invert-foreground/70 text-sm"
		}, "Invoice #INV-2025-0042 has been paid. $2,400.00 received."), el("div", {
			class: "mt-2 flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			class: "bg-background/10 border-border/10 text-invert-foreground",
			onclick: () => toast.dismiss()
		}, "View Receipt")))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "Invert Success Toast"));
}
