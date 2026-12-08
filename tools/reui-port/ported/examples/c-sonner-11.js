// Ported from ReUI's c-sonner-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, toast } from "@nemanjan00/qrp-shadcdn";
import { ExternalLink as LucideExternalLink } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const showStatusToast = () => {
		toast.custom(() => el("div", {
			class: "bg-popover text-popover-foreground border-border rounded-md flex w-[356px] flex-col gap-2 border p-4 shadow-lg"
		}, el("div", {
			class: "flex items-center gap-2"
		}, el("span", {
			class: "flex size-2 rounded-full bg-green-500"
		}), el("p", {
			class: "text-sm font-medium"
		}, "Deployment Successful")), el("div", {
			class: "text-muted-foreground space-y-1 text-xs"
		}, el("div", {
			class: "flex items-center justify-between"
		}, el("span", {}, "Environment"), el("span", {
			class: "text-foreground font-medium"
		}, "Production")), el("div", {
			class: "flex items-center justify-between"
		}, el("span", {}, "Duration"), el("span", {
			class: "text-foreground font-medium"
		}, "42s")), el("div", {
			class: "flex items-center justify-between"
		}, el("span", {}, "Commit"), el("span", {
			class: "text-foreground font-mono font-medium"
		}, "a1b2c3d"))), el("div", {
			class: "mt-1 flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			class: "flex-1",
			onclick: () => toast.dismiss()
		}, lucideIcon("external-link", LucideExternalLink, {
			class: "size-3",
			"aria-hidden": "true"
		}), "View Logs"), Button({
			size: "xs",
			class: "flex-1",
			onclick: () => toast.dismiss()
		}, "Open Site"))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showStatusToast,
		variant: "outline",
		class: "w-fit"
	}, "Deployment Toast"));
}
