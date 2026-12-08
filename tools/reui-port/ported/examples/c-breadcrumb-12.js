// Ported from ReUI's c-breadcrumb-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button } from "@nemanjan00/qrp-shadcdn";
import { House as LucideHouse } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Breadcrumb(BreadcrumbList(BreadcrumbItem(BreadcrumbLink({
		asChild: true
	}, Button({
		size: "icon",
		variant: "outline"
	}, lucideIcon("house", LucideHouse, {
		class: "size-4"
	}), el("span", {
		class: "sr-only"
	}, "Home")))), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbLink({
		href: "#"
	}, "Help Center")), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbPage("Getting Started"))));
}
