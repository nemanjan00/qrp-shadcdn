// Ported from ReUI's c-input-group-39 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger, Field, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Label, Popover, PopoverContent, PopoverTrigger } from "@nemanjan00/qrp-shadcdn";
import { ListFilter as LucideListFilter, MoreHorizontal as LucideMoreHorizontal, Search as LucideSearch, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const statuses = ["Active", "Lead", "Prospect"];
const statusCounts = {
	Active: 12,
	Lead: 7,
	Prospect: 5
};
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
		placeholder: "Search contacts...",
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
		"aria-label": "Filter contacts"
	}, lucideIcon("list-filter", LucideListFilter, {
		class: "size-3.5",
		"aria-hidden": "true"
	}), when(() => s.selectedStatuses.length > 0, () => el("span", {
		class: "tabular-nums"
	}, () => s.selectedStatuses.length), () => "Status"))), PopoverContent({
		align: "end",
		class: "w-44 p-3"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, statuses.map(status => el("div", {
		class: "flex items-center gap-2.5"
	}, Checkbox({
		id: `contact-status-${status}`,
		checked: () => s.selectedStatuses.includes(status),
		onCheckedChange: () => {
			s.selectedStatuses = s.selectedStatuses.includes(status) ? s.selectedStatuses.filter(item => item !== status) : [...s.selectedStatuses, status];
		}
	}), Label({
		for: `contact-status-${status}`,
		class: "flex grow items-center justify-between gap-1.5 font-normal"
	}, status, el("span", {
		class: "text-muted-foreground text-xs"
	}, statusCounts[status]))))))), DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, InputGroupButton({
		variant: "ghost",
		size: "icon-xs",
		"aria-label": "More actions"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-36"
	}, DropdownMenuGroup(DropdownMenuItem("Bulk email"), DropdownMenuItem("Export CSV"), DropdownMenuItem("Add contact")))))));
}
