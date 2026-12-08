// Ported from ReUI's c-combobox-26 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList, ComboboxSeparator, ComboboxTrigger, ComboboxValue, Field, cn } from "@nemanjan00/qrp-shadcdn";
import { Tag } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const noLabelOption = {
	type: "none",
	id: "no-label",
	label: "No label",
	searchText: "No label clear labels remove labels empty"
};
const labelOptions = [{
	type: "label",
	id: "feature",
	value: "feature",
	label: "Feature",
	colorClassName: "bg-sky-500",
	searchText: "Feature product enhancement capability"
}, {
	type: "label",
	id: "bug",
	value: "bug",
	label: "Bug",
	colorClassName: "bg-rose-500",
	searchText: "Bug issue defect problem"
}, {
	type: "label",
	id: "improvement",
	value: "improvement",
	label: "Improvement",
	colorClassName: "bg-emerald-500",
	searchText: "Improvement refinement polish optimization"
}, {
	type: "label",
	id: "design",
	value: "design",
	label: "Design",
	colorClassName: "bg-violet-500",
	searchText: "Design ui ux creative visual"
}];
const labelSelectionOptions = [noLabelOption, ...labelOptions];
function TagGlyph({
	class: className
}) {
	return lucideIcon("tag", Tag, {
		class: cn("size-4 shrink-0", className)
	});
}
function LabelDot({
	option
}) {
	return el("span", {
		"aria-hidden": "true",
		class: cn("size-3 shrink-0 rounded-full", option.colorClassName)
	});
}
function LabelTriggerSummary({
	selectedLabels,
	placeholder
}) {
	if (!selectedLabels.length) {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, TagGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "text-muted-foreground truncate"
		}, placeholder));
	}
	const visibleLabels = selectedLabels.slice(0, 3);
	const hiddenLabelCount = selectedLabels.length - visibleLabels.length;
	const selectedLabelText = selectedLabels.map(label => label.label).join(", ");
	if (selectedLabels.length === 1) {
		const [label] = selectedLabels;
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, LabelDot({
			option: label
		}), el("span", {
			class: "truncate"
		}, label.label));
	}
	return el("span", {
		class: "flex min-w-0 items-center gap-1"
	}, el("span", {
		class: "sr-only"
	}, "Selected labels: ", selectedLabelText), visibleLabels.map(label => LabelDot({
		option: label
	})), hiddenLabelCount > 0 ? el("span", {
		class: "text-muted-foreground ml-0.5 text-xs tabular-nums"
	}, "+", hiddenLabelCount) : null);
}
function LabelOptionRow({
	option
}) {
	if (option.type === "none") {
		return el("span", {
			class: "truncate"
		}, option.label);
	}
	return el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, LabelDot({
		option: option
	}), el("span", {
		class: "truncate"
	}, option.label));
}
function isLabelSelectionItemEqual(item, value) {
	return item.id === value.id;
}
export default function Pattern() {
	const s = state({
		labels: labelOptions
	});
	function handleLabelsChange(nextItems) {
		if (nextItems.some(item => item.type === "none")) {
			s.labels = [];
			return;
		}
		s.labels = nextItems.filter(item => item.type === "label");
	}
	return Field({
		class: "max-w-xs"
	}, Combobox({
		multiple: true,
		items: labelSelectionOptions,
		value: () => s.labels,
		onValueChange: handleLabelsChange,
		itemToStringValue: item => item.searchText,
		isItemEqualToValue: isLabelSelectionItemEqual,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, ComboboxValue({
		placeholder: "Add label"
	}, selectedLabels => LabelTriggerSummary({
		selectedLabels: selectedLabels ?? [],
		placeholder: "Add label"
	}))), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxInput({
		showTrigger: false,
		placeholder: "Select labels",
		class: "mb-1"
	}), ComboboxEmpty("No labels found."), ComboboxList(ComboboxItem({
		value: noLabelOption
	}, LabelOptionRow({
		option: noLabelOption
	})), ComboboxSeparator(), labelOptions.map(item => ComboboxItem({
		value: item
	}, LabelOptionRow({
		option: item
	})))))));
}
