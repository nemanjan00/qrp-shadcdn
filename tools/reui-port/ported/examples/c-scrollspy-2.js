// Ported from ReUI's c-scrollspy-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, ScrollArea } from "@nemanjan00/qrp-shadcdn";
import { Scrollspy } from "@nemanjan00/qrp-shadcdn/reui/scrollspy";
export default function Pattern() {
	// The content column is the scroll target; it is built after the nav,
	// so the nav reads it through a thunk.
	const parent = { node: null };
	const nav = [{
		id: "section-6",
		label: "Section 1"
	}, {
		id: "section-7",
		label: "Section 2"
	}, {
		id: "section-8",
		label: "Section 3"
	}, {
		id: "section-9",
		label: "Section 4"
	}, {
		id: "section-10",
		label: "Section 5"
	}];
	return el("div", {
		class: "w-full space-y-5"
	}, el("div", {
		class: "flex w-full gap-2"
	}, Scrollspy({
		offset: 50,
		target: () => parent.node,
		class: "flex gap-2.5"
	}, nav.map(item => Button({
		variant: "outline",
		"data-scrollspy-anchor": item.id,
		class: "data-[active=true]:bg-primary data-[active=true]:text-primary-foreground"
	}, item.label)))), (parent.node = el("div", {
		class: "w-full"
	}, ScrollArea({
		class: "h-[400px] grow"
	}, el("div", {
		class: "space-y-8"
	}, nav.map(item => el("div", {
		id: item.id,
		class: "space-y-2.5"
	}, el("h3", {
		class: "text-foreground text-base"
	}, item.label), el("div", {
		class: "bg-muted rounded-2xl h-[350px]"
	}))))))));
}
