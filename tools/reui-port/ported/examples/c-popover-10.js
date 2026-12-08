// Ported from ReUI's c-popover-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger, Slider, Switch } from "@nemanjan00/qrp-shadcdn";
import { Settings as LucideSettings } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		volume: [75]
	});
	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, Popover(PopoverTrigger({ asChild: true }, Button({
		variant: "outline",
		size: "icon"
	}, lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	}))), PopoverContent({
		class: "w-72 gap-0 p-0",
		align: "end"
	}, el("div", {
		class: "border-b p-3"
	}, el("h4", {
		class: "m-0 font-medium"
	}, "Quick Settings"), el("p", {
		class: "text-muted-foreground"
	}, "Adjust your preferences.")), el("div", {
		class: "space-y-3 p-3 pb-4"
	}, el("div", {
		class: "flex items-center justify-between"
	}, el("label", {
		for: "qs-dark"
	}, "Dark Mode"), Switch({
		id: "qs-dark"
	})), el("div", {
		class: "flex items-center justify-between"
	}, el("label", {
		for: "qs-notif"
	}, "Notifications"), Switch({
		id: "qs-notif",
		defaultChecked: true
	})), el("div", {
		class: "space-y-2"
	}, el("div", {
		class: "flex items-center justify-between"
	}, el("label", {}, "Volume"), el("span", {
		class: "text-muted-foreground"
	}, () => s.volume[0], "%")), Slider({
		value: () => s.volume,
		onValueChange: v => s.volume = v,
		max: 100,
		step: 1
	}))))));
}
