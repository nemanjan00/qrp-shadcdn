// Ported from ReUI's c-switch-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Field, FieldContent, FieldGroup, FieldLabel, FieldTitle, Switch } from "@nemanjan00/qrp-shadcdn";
import { BarChart3, Bug, Database, Globe } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const features = [{
	id: "feat-analytics",
	title: "Analytics",
	description: "Track page views and user interactions",
	checked: true,
	icon: lucideIcon("bar-chart-3", BarChart3, {
		"aria-hidden": "true",
		class: "size-4"
	})
}, {
	id: "feat-logging",
	title: "Error Logging",
	description: "Capture and report runtime errors",
	checked: true,
	icon: lucideIcon("bug", Bug, {
		"aria-hidden": "true",
		class: "size-4"
	})
}, {
	id: "feat-cdn",
	title: "CDN Caching",
	description: "Serve static assets from edge network",
	checked: false,
	icon: lucideIcon("globe", Globe, {
		"aria-hidden": "true",
		class: "size-4"
	})
}, {
	id: "feat-backup",
	title: "Auto Backup",
	description: "Daily snapshots of your database",
	checked: false,
	icon: lucideIcon("database", Database, {
		"aria-hidden": "true",
		class: "size-4"
	})
}];
export default function Pattern() {
	return FieldGroup({
		class: "grid w-full max-w-md grid-cols-2 gap-4"
	}, features.map(feature => FieldLabel({
		for: feature.id,
		class: "p-0!"
	}, Field({
		orientation: "horizontal"
	}, FieldContent(FieldTitle({
		class: "flex items-start gap-2"
	}, el("div", {
		class: "bg-background border-border flex shrink-0 items-center justify-center rounded-md border p-1.5 shadow-xs shadow-black/5"
	}, feature.icon), el("div", {
		class: "flex flex-col items-start gap-0.5"
	}, el("span", {
		class: "text-sm font-semibold"
	}, feature.title), el("span", {
		class: "text-muted-foreground text-xs"
	}, feature.description)))), Switch({
		id: feature.id,
		defaultChecked: feature.checked,
		size: "sm"
	})))));
}
