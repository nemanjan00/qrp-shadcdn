// Ported from ReUI's c-sortable-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { toast } from "@nemanjan00/qrp-shadcdn";
import { Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { GripVertical } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultOptionGroups = [{
	id: "1",
	name: "Colors",
	values: [{
		id: "1-1",
		value: "White"
	}, {
		id: "1-2",
		value: "Black"
	}, {
		id: "1-3",
		value: "Grey"
	}, {
		id: "1-4",
		value: "Green"
	}]
}, {
	id: "2",
	name: "Sizes",
	values: [{
		id: "2-1",
		value: "Small"
	}, {
		id: "2-2",
		value: "Medium"
	}, {
		id: "2-3",
		value: "Large"
	}]
}, {
	id: "3",
	name: "Materials",
	values: [{
		id: "3-1",
		value: "Cotton"
	}, {
		id: "3-2",
		value: "Polyester"
	}, {
		id: "3-3",
		value: "Wool"
	}]
}];
export default function Pattern() {
	const s = state({
		optionGroups: defaultOptionGroups
	});
	const handleParentReorder = newGroups => {
		s.optionGroups = newGroups;
		toast.success("Option groups reordered successfully!", {
			description: `${newGroups.map((group, index) => `${index + 1}. ${group.name}`).join(", ")}`
		});
	};
	const getParentValue = group => group.id;
	const getChildValue = value => value.id;
	const handleChildReorder = (groupId, newValues) => {
		s.optionGroups = (prev => prev.map(group => group.id === groupId ? {
			...group,
			values: newValues
		} : group))(s.optionGroups);
		toast.success("Values reordered successfully!", {
			description: newValues.map((value, index) => `${index + 1}. ${value.value}`).join(", ")
		});
	};
	return el("div", {
		class: "mx-auto w-full max-w-sm space-y-6 p-6"
	}, Sortable({
		value: () => s.optionGroups,
		onValueChange: handleParentReorder,
		getItemValue: getParentValue,
		strategy: "vertical",
		class: "space-y-4"
	}, list(() => s.optionGroups, group => group.id, group => SortableItem({
		value: group.id
	}, Card({
		class: "p-2"
	}, CardContent({
		class: "p-0"
	}, el("div", {
		class: "mb-2 flex items-center gap-2"
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground cursor-grab"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "h-4 w-4"
	})), el("h3", {
		class: "text-sm font-semibold"
	}, group.name)), Sortable({
		value: () => group.values,
		onValueChange: newValues => handleChildReorder(group.id, newValues),
		getItemValue: getChildValue,
		strategy: "vertical",
		class: "space-y-2"
	}, list(() => group.values, value => value.id, value => SortableItem({
		value: value.id
	}, el("div", {
		class: "border-border rounded-md flex items-center gap-2 border p-1.5"
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground cursor-grab"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "h-4 w-4"
	})), el("span", {
		class: "flex-1 text-sm"
	}, value.value)))))))))));
}
