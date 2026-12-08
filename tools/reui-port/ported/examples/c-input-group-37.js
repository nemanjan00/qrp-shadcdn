// Ported from ReUI's c-input-group-37 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Checkbox, Field, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Label, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { ListFilter as LucideListFilter, Search as LucideSearch, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const statuses = ["Pending", "Shipped", "Cancelled"];
function toggleStatus(values, value) {
	return values.includes(value) ? values.filter(item => item !== value) : [...values, value];
}
export default function Pattern() {
	const s = state({
		searchQuery: "",
		selectedStatuses: []
	});
	return Field({
		class: "max-w-sm"
	}, InputGroup(InputGroupAddon({
		align: "inline-start"
	}, lucideIcon("search", LucideSearch, {
		"aria-hidden": "true"
	})), InputGroupInput({
		placeholder: "Search orders...",
		value: () => s.searchQuery,
		oninput: event => {
			s.searchQuery = event.target.value;
		}
	}), InputGroupAddon({
		align: "inline-end",
		class: "gap-1"
	}, when(() => s.searchQuery.length > 0, () => InputGroupButton({
		"aria-label": "Clear search",
		size: "icon-xs",
		variant: "ghost",
		onclick: () => {
			s.searchQuery = "";
		}
	}, lucideIcon("x", LucideX, {
		"aria-hidden": "true"
	}))), Popover(PopoverTrigger({
		// The stock trigger keeps its child's data-slot; Radix's asChild merge gives it the trigger's.
		"data-slot": "popover-trigger"
	}, InputGroupButton({
		variant: "ghost",
		size: "xs",
		class: "gap-1.5",
		"aria-label": "Filter order status"
	}, lucideIcon("list-filter", LucideListFilter, {
		class: "size-3.5",
		"aria-hidden": "true"
	}), "Status", when(() => s.selectedStatuses.length > 0, () => el("span", {
		class: "text-muted-foreground tabular-nums"
	}, () => s.selectedStatuses.length)))), PopoverContent({
		align: "end",
		class: "w-40 p-3"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, statuses.map(status => el("div", {
		class: "flex items-center gap-2.5"
	}, Checkbox({
		id: `order-status-${status}`,
		checked: () => s.selectedStatuses.includes(status),
		onCheckedChange: () => {
			s.selectedStatuses = toggleStatus(s.selectedStatuses, status);
		}
	}), Label({
		for: `order-status-${status}`,
		class: "text-sm font-normal"
	}, status)))))))));
}
