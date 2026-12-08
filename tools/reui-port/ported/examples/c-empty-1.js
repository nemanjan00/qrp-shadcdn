// Ported from ReUI's c-empty-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@nemanjan00/qrp-shadcdn";
import { ArrowUpRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Empty(EmptyHeader(EmptyTitle("No projects yet"), EmptyDescription("You haven't created any projects yet. Get started by creating your first project.")), EmptyContent(el("div", {
		class: "flex gap-2"
	}, Button({
		as: "a",
		href: "#"
	}, "Create project"), Button({
		variant: "outline"
	}, "Import project")), Button({
		variant: "link",
		as: "a",
		href: "#",
		class: "text-muted-foreground"
	}, "Learn more", " ", lucideIcon("arrow-up-right", ArrowUpRight, {})))));
}
