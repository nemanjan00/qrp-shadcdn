// Ported from ReUI's c-collapsible-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { ChevronsUpDown as LucideChevronsUpDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "h-48 w-full max-w-xs"
	}, Collapsible({
		class: "flex w-full flex-col gap-2"
	}, el("div", {
		class: "flex items-center justify-between gap-4 px-2"
	}, el("h4", {
		class: "text-sm font-semibold"
	}, "Order #4189"), CollapsibleTrigger({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "icon",
		class: "size-8"
	}, lucideIcon("chevrons-up-down", LucideChevronsUpDown, {
		"aria-hidden": "true",
		class: "size-4"
	}), el("span", {
		class: "sr-only"
	}, "Toggle details")))), el("div", {
		class: "bg-muted/30 rounded-lg flex items-center justify-between border px-3 py-2 text-sm"
	}, el("span", {
		class: "text-muted-foreground"
	}, "Status"), Badge({
		variant: "success-light"
	}, "Shipped")), CollapsibleContent({
		class: "flex flex-col gap-2"
	}, el("div", {
		class: "rounded-lg border px-3 py-2 text-sm"
	}, el("p", {
		class: "font-medium"
	}, "Shipping address"), el("p", {
		class: "text-muted-foreground"
	}, "100 Market St, San Francisco")), el("div", {
		class: "rounded-lg border px-3 py-2 text-sm"
	}, el("p", {
		class: "font-medium"
	}, "Items"), el("p", {
		class: "text-muted-foreground"
	}, "2x Studio Headphones")))));
}
