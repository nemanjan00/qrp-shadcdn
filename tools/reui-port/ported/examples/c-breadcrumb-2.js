// Ported from ReUI's c-breadcrumb-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Breadcrumb, BreadcrumbEllipsis, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Breadcrumb(BreadcrumbList(BreadcrumbItem(BreadcrumbLink({
		href: "#"
	}, "Home")), BreadcrumbSeparator(), BreadcrumbItem(DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		size: "icon-sm",
		variant: "ghost"
	}, BreadcrumbEllipsis({
		"aria-hidden": "true"
	}), el("span", {
		class: "sr-only"
	}, "Toggle menu"))), DropdownMenuContent({
		align: "start"
	}, DropdownMenuItem("Documentation"), DropdownMenuItem("Themes"), DropdownMenuItem("GitHub")))), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbLink({
		href: "#"
	}, "Components")), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbPage("Breadcrumb"))));
}
