// Ported from ReUI's c-command-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, Kbd } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { File as LucideFile, Search as LucideSearch } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const files = [{
	name: "page.tsx",
	path: "src/app/page.tsx",
	type: "tsx"
}, {
	name: "layout.tsx",
	path: "src/app/layout.tsx",
	type: "tsx"
}, {
	name: "globals.css",
	path: "src/styles/globals.css",
	type: "css"
}, {
	name: "utils.ts",
	path: "src/lib/utils.ts",
	type: "ts"
}, {
	name: "api.ts",
	path: "src/lib/api.ts",
	type: "ts"
}, {
	name: "button.tsx",
	path: "src/components/ui/button.tsx",
	type: "tsx"
}, {
	name: "package.json",
	path: "package.json",
	type: "json"
}, {
	name: "README.md",
	path: "README.md",
	type: "md"
}];
export default function Pattern() {
	const s = state({
		open: false
	});
	return [Button({
		onclick: () => s.open = true,
		variant: "outline",
		class: "w-52"
	}, lucideIcon("search", LucideSearch, {
		class: "size-4"
	}), "Search files...", Kbd({
		class: "ml-auto"
	}, "⌘K")), CommandDialog({
		open: [s, "open"],
		// radix-vega's CommandDialog has no close button unless asked (new-york's does).
		showCloseButton: false
	}, Command({
		class: "**:data-[selected=true]:bg-muted **:data-selected:bg-transparent"
	}, CommandInput({
		placeholder: "Search files by name..."
	}), CommandList(CommandEmpty("No files found."), CommandGroup({
		heading: "Files"
	}, files.map(file => CommandItem({
		class: "gap-2.5"
	}, lucideIcon("file", LucideFile, {
		class: "size-4 shrink-0"
	}), el("div", {
		class: "flex flex-1 items-center gap-2"
	}, el("span", {
		class: "font-medium"
	}, file.name), el("span", {
		class: "text-muted-foreground truncate text-xs"
	}, file.path)), el("div", {
		class: "ml-auto",
		"data-slot": "command-shortcut"
	}, Badge({
		variant: "outline",
		size: "sm"
	}, file.type))))))))];
}
