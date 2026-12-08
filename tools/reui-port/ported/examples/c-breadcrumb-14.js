// Ported from ReUI's c-breadcrumb-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button } from "@nemanjan00/qrp-shadcdn";
import { ChevronRight as LucideChevronRight, House as LucideHouse, LayoutGrid as LucideLayoutGrid, Settings as LucideSettings } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Breadcrumb(BreadcrumbList({
		class: "sm:gap-1"
	}, BreadcrumbItem(BreadcrumbLink({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "sm"
	}, lucideIcon("house", LucideHouse, {}), "Home"))), BreadcrumbSeparator(lucideIcon("chevron-right", LucideChevronRight, {})), BreadcrumbItem(BreadcrumbLink({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "sm"
	}, lucideIcon("layout-grid", LucideLayoutGrid, {}), "Workspace"))), BreadcrumbSeparator(lucideIcon("chevron-right", LucideChevronRight, {})), BreadcrumbItem(BreadcrumbPage(Button({
		variant: "secondary",
		size: "sm"
	}, lucideIcon("settings", LucideSettings, {}), "Settings")))));
}
