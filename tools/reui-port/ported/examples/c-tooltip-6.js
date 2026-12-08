// Ported from ReUI's c-tooltip-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, TooltipProvider(Tooltip(TooltipTrigger({ asChild: true }, Button({
		variant: "outline",
		class: "w-fit"
	}, "System Status")), TooltipContent({
		class: "p-2"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, el("div", {
		class: "flex items-center justify-between gap-4"
	}, el("span", {
		class: "font-medium"
	}, "API"), Badge({
		variant: "success",
		size: "sm"
	}, "Operational")), el("div", {
		class: "flex items-center justify-between gap-4"
	}, el("span", {
		class: "font-medium"
	}, "Database"), Badge({
		variant: "info",
		size: "sm"
	}, "Operational")), el("div", {
		class: "flex items-center justify-between gap-4"
	}, el("span", {
		class: "font-medium"
	}, "CDN"), Badge({
		variant: "warning",
		size: "sm"
	}, "Degraded")), el("p", {
		class: "text-[10px] opacity-80"
	}, "Updated 2 min ago"))))));
}
