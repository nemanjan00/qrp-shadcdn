// Ported from ReUI's c-combobox-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger, ComboboxValue, Field, cn } from "@nemanjan00/qrp-shadcdn";
import { Circle, CircleCheck, CircleDot, CircleX, PauseCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const statusOptions = [{
	value: "backlog",
	label: "Backlog",
	tone: "backlog"
}, {
	value: "planned",
	label: "Planned",
	tone: "planned"
}, {
	value: "in-progress",
	label: "In Progress",
	tone: "inProgress"
}, {
	value: "paused",
	label: "Paused",
	tone: "paused"
}, {
	value: "completed",
	label: "Completed",
	tone: "completed"
}, {
	value: "cancelled",
	label: "Cancelled",
	tone: "cancelled"
}];
function StatusGlyph({
	tone,
	class: className
}) {
	switch (tone) {
		case "backlog":
			return lucideIcon("circle-dot", CircleDot, {
				class: cn("text-muted-foreground/70! **:text-muted-foreground/70! size-4 shrink-0", className)
			});
		case "planned":
			return lucideIcon("circle", Circle, {
				class: cn("text-foreground/70! [&_*]:text-foreground/70! size-4 shrink-0", className)
			});
		case "inProgress":
			return lucideIcon("circle-dot", CircleDot, {
				class: cn("size-4 shrink-0 text-sky-500! [&_*]:text-sky-500!", className)
			});
		case "paused":
			return lucideIcon("pause-circle", PauseCircle, {
				class: cn("size-4 shrink-0 text-amber-500! [&_*]:text-amber-500!", className)
			});
		case "completed":
			return lucideIcon("circle-check", CircleCheck, {
				class: cn("size-4 shrink-0 text-emerald-500! [&_*]:text-emerald-500!", className)
			});
		case "cancelled":
			return lucideIcon("circle-x", CircleX, {
				class: cn("text-muted-foreground! [&_*]:text-muted-foreground! size-4 shrink-0", className)
			});
	}
}
function StatusLabel({
	status,
	class: className
}) {
	return el("span", {
		class: cn("flex min-w-0 items-center gap-2", className)
	}, StatusGlyph({
		tone: status.tone
	}), el("span", {
		class: "truncate"
	}, status.label));
}
export default function Pattern() {
	const s = state({
		status: statusOptions[1]
	});
	return Field({
		class: "max-w-xs"
	}, Combobox({
		items: statusOptions,
		value: [s, "status"],
		itemToStringValue: item => item.label,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, ComboboxValue({
		placeholder: "Set status"
	}, selectedStatus => selectedStatus ? StatusLabel({
		status: selectedStatus
	}) : el("span", {
		class: "text-muted-foreground"
	}, "Set status"))), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxInput({
		showTrigger: false,
		placeholder: "Change status",
		class: "mb-1"
	}), ComboboxEmpty("No statuses found."), ComboboxList(item => ComboboxItem({
		value: item
	}, StatusLabel({
		status: item
	}))))));
}
