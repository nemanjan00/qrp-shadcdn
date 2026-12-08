// Ported from ReUI's c-combobox-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxTrigger, ComboboxValue, Field, cn } from "@nemanjan00/qrp-shadcdn";
import { MoreHorizontal, TriangleAlert } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const priorityOptions = [{
	value: "none",
	label: "No Priority",
	tone: "none"
}, {
	value: "low",
	label: "Low",
	tone: "low"
}, {
	value: "medium",
	label: "Medium",
	tone: "medium"
}, {
	value: "high",
	label: "High",
	tone: "high"
}, {
	value: "urgent",
	label: "Urgent",
	tone: "urgent"
}];
function LowPriorityIcon({
	class: className
}) {
	return el("svg", {
		"aria-hidden": "true",
		viewBox: "0 0 16 16",
		fill: "none",
		class: cn("size-4 shrink-0", className)
	}, el("rect", {
		x: "3",
		y: "9",
		width: "2.5",
		height: "4",
		rx: "1",
		fill: "currentColor"
	}), el("rect", {
		x: "7",
		y: "6",
		width: "2.5",
		height: "7",
		rx: "1",
		fill: "currentColor",
		opacity: "0.28"
	}), el("rect", {
		x: "11",
		y: "3",
		width: "2.5",
		height: "10",
		rx: "1",
		fill: "currentColor",
		opacity: "0.28"
	}));
}
function MediumPriorityIcon({
	class: className
}) {
	return el("svg", {
		"aria-hidden": "true",
		viewBox: "0 0 16 16",
		fill: "none",
		class: cn("size-4 shrink-0", className)
	}, el("rect", {
		x: "3",
		y: "9",
		width: "2.5",
		height: "4",
		rx: "1",
		fill: "currentColor"
	}), el("rect", {
		x: "7",
		y: "6",
		width: "2.5",
		height: "7",
		rx: "1",
		fill: "currentColor"
	}), el("rect", {
		x: "11",
		y: "3",
		width: "2.5",
		height: "10",
		rx: "1",
		fill: "currentColor",
		opacity: "0.28"
	}));
}
function HighPriorityIcon({
	class: className
}) {
	return el("svg", {
		"aria-hidden": "true",
		viewBox: "0 0 16 16",
		fill: "none",
		class: cn("size-4 shrink-0", className)
	}, el("rect", {
		x: "3",
		y: "9",
		width: "2.5",
		height: "4",
		rx: "1",
		fill: "currentColor"
	}), el("rect", {
		x: "7",
		y: "6",
		width: "2.5",
		height: "7",
		rx: "1",
		fill: "currentColor"
	}), el("rect", {
		x: "11",
		y: "3",
		width: "2.5",
		height: "10",
		rx: "1",
		fill: "currentColor"
	}));
}
function PriorityGlyph({
	tone,
	class: className
}) {
	switch (tone) {
		case "none":
			return lucideIcon("more-horizontal", MoreHorizontal, {
				class: cn("text-muted-foreground! [&_*]:text-muted-foreground! size-4 shrink-0", className)
			});
		case "low":
			return LowPriorityIcon({
				class: cn("text-foreground! [&_*]:text-foreground!", className)
			});
		case "medium":
			return MediumPriorityIcon({
				class: cn("text-foreground! [&_*]:text-foreground!", className)
			});
		case "high":
			return HighPriorityIcon({
				class: cn("text-foreground! [&_*]:text-foreground!", className)
			});
		case "urgent":
			return lucideIcon("triangle-alert", TriangleAlert, {
				class: cn("size-4 shrink-0 text-yellow-500! [&_*]:text-yellow-500!", className)
			});
	}
}
function PriorityLabel({
	priority,
	class: className
}) {
	const labelClassName = priority.tone === "urgent" ? "text-yellow-500!" : "text-foreground!";
	return el("span", {
		class: cn("text-foreground! flex min-w-0 items-center gap-2", priority.tone === "urgent" && "text-yellow-500!", className)
	}, PriorityGlyph({
		tone: priority.tone
	}), el("span", {
		class: cn("truncate", labelClassName)
	}, priority.label));
}
export default function Pattern() {
	const s = state({
		priority: priorityOptions[0]
	});
	return Field({
		class: "max-w-xs"
	}, Combobox({
		items: priorityOptions,
		value: [s, "priority"],
		itemToStringValue: item => item.label,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, ComboboxValue({
		placeholder: "Set priority"
	}, selectedPriority => selectedPriority ? PriorityLabel({
		priority: selectedPriority
	}) : el("span", {
		class: "text-muted-foreground"
	}, "Set priority"))), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxInput({
		showTrigger: false,
		placeholder: "Change priority",
		class: "mb-1"
	}), ComboboxEmpty("No priorities found."), ComboboxList(item => ComboboxItem({
		value: item
	}, PriorityLabel({
		priority: item
	}))))));
}
