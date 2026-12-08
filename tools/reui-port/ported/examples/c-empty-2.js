// Ported from ReUI's c-empty-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@nemanjan00/qrp-shadcdn";
import { ArrowUpRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Empty({
		class: "bg-muted"
	}, EmptyHeader(EmptyTitle("No results found"), EmptyDescription("No results found for your search. Try adjusting your search terms.")), EmptyContent(Button("Try again"), Button({
		variant: "link",
		as: "a",
		href: "#",
		class: "text-muted-foreground"
	}, "Learn more", " ", lucideIcon("arrow-up-right", ArrowUpRight, {})))));
}
