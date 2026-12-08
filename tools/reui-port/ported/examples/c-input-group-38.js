// Ported from ReUI's c-input-group-38 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger, Field, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown, Globe as LucideGlobe, Search as LucideSearch, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const regions = ["Global", "United States", "Europe", "APAC"];
export default function Pattern() {
	const s = state({
		searchQuery: "",
		region: regions[0]
	});
	return Field({
		class: "max-w-sm"
	}, InputGroup(InputGroupAddon({
		align: "inline-start"
	}, lucideIcon("search", LucideSearch, {
		"aria-hidden": "true"
	})), InputGroupInput({
		placeholder: "Search companies...",
		value: () => s.searchQuery,
		oninput: event => s.searchQuery = event.target.value
	}), InputGroupAddon({
		align: "inline-end",
		class: "gap-1"
	}, () => s.searchQuery.length > 0 ? InputGroupButton({
		"aria-label": "Clear search",
		size: "icon-xs",
		variant: "ghost",
		onclick: () => s.searchQuery = ""
	}, lucideIcon("x", LucideX, {
		"aria-hidden": "true"
	})) : null, DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, InputGroupButton({
		variant: "ghost",
		size: "xs",
		class: "gap-1.5",
		"aria-label": "Select region"
	}, lucideIcon("globe", LucideGlobe, {
		class: "size-3.5",
		"aria-hidden": "true"
	}), () => s.region, lucideIcon("chevron-down", LucideChevronDown, {
		class: "size-3 opacity-60",
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-32"
	}, DropdownMenuGroup(regions.map(item => DropdownMenuItem({
		onSelect: () => s.region = item
	}, item))))))));
}
