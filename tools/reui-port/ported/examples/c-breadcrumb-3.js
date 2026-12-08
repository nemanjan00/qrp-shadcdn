// Ported from ReUI's c-breadcrumb-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@nemanjan00/qrp-shadcdn";
export default function Pattern() {
	return Breadcrumb(BreadcrumbList(BreadcrumbItem(BreadcrumbLink({
		asChild: true
	}, el("a", {
		href: "#"
	}, "Home"))), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbLink({
		asChild: true
	}, el("a", {
		href: "#"
	}, "Components"))), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbPage("Breadcrumb"))));
}
