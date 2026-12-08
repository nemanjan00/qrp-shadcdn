// Ported from ReUI's c-sonner-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
import { AlertTriangle as LucideAlertTriangle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const showToast = () => {
		toast.custom(() => el("div", {
			class: "bg-invert text-invert-foreground rounded-md flex w-[356px] items-start gap-3 border border-transparent p-4 shadow-lg"
		}, el("div", {
			class: "flex size-6 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white"
		}, lucideIcon("alert-triangle", LucideAlertTriangle, {
			class: "size-3.5"
		})), el("div", {
			class: "flex flex-1 flex-col gap-1"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "Session Expiring"), el("p", {
			class: "text-invert-foreground/70 text-sm"
		}, "Your session will expire in 5 minutes due to inactivity."), el("div", {
			class: "mt-2"
		}, Button({
			size: "xs",
			class: "border-amber-700 bg-amber-500 text-white hover:border-amber-800 hover:bg-amber-600",
			onclick: () => {
				toast.dismiss();
				toast.success("Session extended");
			}
		}, "Extend Session")))), {
			duration: 10000
		});
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "Invert Warning Toast"));
}
