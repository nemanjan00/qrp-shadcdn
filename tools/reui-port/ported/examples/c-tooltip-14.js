// Ported from ReUI's c-tooltip-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { FileText as LucideFileText } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({
		asChild: false,
		class: "text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
	}, el("div", {
		class: "flex items-center gap-1"
	}, lucideIcon("file-text", LucideFileText, {
		class: "size-4",
		"aria-hidden": "true"
	}), el("span", {
		class: "text-sm"
	}, "report-q4.pdf"))), TooltipContent({
		class: "p-3"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, el("div", {
		class: "flex items-center gap-2"
	}, el("div", {
		class: "bg-muted rounded-md flex size-8 shrink-0 items-center justify-center"
	}, lucideIcon("file-text", LucideFileText, {
		class: "text-muted-foreground size-4",
		"aria-hidden": "true"
	})), el("div", {
		class: "flex flex-col gap-0.5"
	}, el("span", {
		class: "font-medium"
	}, "report-q4.pdf"), el("span", {
		class: "opacity-80"
	}, "2.4 MB · Uploaded 3 days ago"))), el("div", {
		class: "flex items-center gap-1.5"
	}, Badge({
		variant: "info",
		size: "xs"
	}, "PDF"), Badge({
		variant: "success",
		size: "xs"
	}, "Verified")))))));
}
