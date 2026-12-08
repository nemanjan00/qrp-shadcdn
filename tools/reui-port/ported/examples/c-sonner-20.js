// Ported from ReUI's c-sonner-20 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Separator, toast } from "@nemanjan00/qrp-shadcdn";
import { Link as LucideLink, Settings as LucideSettings } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const showToast = () => {
		toast.custom(() => el("div", {
			class: "bg-popover text-popover-foreground border-border rounded-md flex w-[356px] flex-col gap-3 border p-4 shadow-lg"
		}, el("div", {
			class: "flex items-center gap-3"
		}, el("div", {
			class: "rounded-lg flex size-10 shrink-0 items-center justify-center bg-linear-to-br from-violet-500 to-purple-600 text-white shadow-sm"
		}, lucideIcon("link", LucideLink, {
			class: "size-5",
			"aria-hidden": "true"
		})), el("div", {
			class: "flex flex-1 flex-col gap-0.5"
		}, el("p", {
			class: "text-sm font-semibold"
		}, "Integration Connected"), el("p", {
			class: "text-muted-foreground text-xs"
		}, "workspace.slack.com")), el("span", {
			class: "flex items-center gap-1 text-xs text-green-600"
		}, el("span", {
			class: "size-1.5 rounded-full bg-green-500"
		}), "Active")), Separator(), el("div", {
			class: "text-muted-foreground flex items-center justify-between text-xs"
		}, el("span", {}, "Syncing 3 channels"), el("span", {}, "Last sync: just now")), el("div", {
			class: "flex gap-2"
		}, Button({
			size: "xs",
			variant: "outline",
			class: "flex-1",
			onclick: () => toast.dismiss()
		}, lucideIcon("settings", LucideSettings, {
			class: "size-3",
			"aria-hidden": "true"
		}), "Configure"), Button({
			size: "xs",
			class: "flex-1",
			onclick: () => toast.dismiss()
		}, "Open Dashboard"))));
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showToast,
		variant: "outline",
		class: "w-fit"
	}, "Integration Toast"));
}
