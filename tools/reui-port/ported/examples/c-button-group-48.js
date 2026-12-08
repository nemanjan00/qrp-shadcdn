// Ported from ReUI's c-button-group-48 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state } from "@nemanjan00/qrp";
import { Button, ButtonGroup, ButtonGroupSeparator, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { ChevronDown as LucideChevronDown, Download as LucideDownload, FileJson as LucideFileJson, FileSpreadsheet as LucideFileSpreadsheet, FileText as LucideFileText, LayoutGrid as LucideLayoutGrid, List as LucideList, ListFilter as LucideListFilter } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const icons = {
	filter: lucideIcon("list-filter", LucideListFilter, {
		"aria-hidden": "true"
	}),
	download: lucideIcon("download", LucideDownload, {
		"aria-hidden": "true"
	}),
	chevronDown: lucideIcon("chevron-down", LucideChevronDown, {
		"aria-hidden": "true"
	}),
	grid: lucideIcon("layout-grid", LucideLayoutGrid, {
		"aria-hidden": "true"
	}),
	list: lucideIcon("list", LucideList, {
		"aria-hidden": "true"
	}),
	fileSpreadsheet: lucideIcon("file-spreadsheet", LucideFileSpreadsheet, {
		"aria-hidden": "true"
	}),
	fileJson: lucideIcon("file-json", LucideFileJson, {
		"aria-hidden": "true"
	}),
	filePdf: lucideIcon("file-text", LucideFileText, {
		"aria-hidden": "true"
	})
};
export default function Pattern() {
	const s = state({
		view: "grid"
	});
	return ButtonGroup(Button({
		variant: "outline"
	}, icons.filter, "Filter"), ButtonGroupSeparator(), Button({
		variant: "outline"
	}, icons.download, "Export CSV"), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, Button({
		variant: "outline",
		size: "icon",
		class: "shrink-0",
		"aria-label": "More export options"
	}, icons.chevronDown)), DropdownMenuContent({
		align: "end",
		class: "w-40"
	}, DropdownMenuGroup(DropdownMenuItem(icons.fileSpreadsheet, "Export Excel"), DropdownMenuItem(icons.fileJson, "Export JSON"), DropdownMenuItem(icons.filePdf, "Export PDF")))), Button({
		variant: "outline",
		size: "icon",
		"aria-label": "Grid view",
		class: () => cn(s.view === "grid" ? "bg-muted" : ""),
		onclick: () => s.view = "grid"
	}, icons.grid), Button({
		variant: "outline",
		size: "icon",
		"aria-label": "List view",
		class: () => cn(s.view === "list" ? "bg-muted" : ""),
		onclick: () => s.view = "list"
	}, icons.list));
}
