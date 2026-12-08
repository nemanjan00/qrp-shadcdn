// Ported from ReUI's c-collapsible-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardHeader, Collapsible, CollapsibleContent, CollapsibleTrigger, Item, ItemActions, ItemMedia, ItemTitle, Tabs, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { ChevronRight as LucideChevronRight, Download as LucideDownload, File as LucideFile, Folder as LucideFolder, Trash as LucideTrash } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const fileTree = [{
	name: "components",
	items: [{
		name: "ui",
		items: [{
			name: "button.tsx"
		}, {
			name: "card.tsx"
		}, {
			name: "dialog.tsx"
		}]
	}, {
		name: "login-form.tsx"
	}]
}, {
	name: "lib",
	items: [{
		name: "utils.ts"
	}, {
		name: "api.ts"
	}]
}, {
	name: "hooks",
	items: [{
		name: "use-debounce.ts"
	}, {
		name: "use-local-storage.ts"
	}]
}, {
	name: "app.tsx"
}, {
	name: "package.json"
}];
function TreeItem({
	item,
	level = 0,
	selectedId,
	onSelect
}) {
	const isFolder = "items" in item;
	if (isFolder) {
		return Collapsible(CollapsibleTrigger({
			asChild: true
		}, Item({
			as: "button",
			type: "button",
			size: "xs",
			class: "hover:bg-accent aria-expanded:bg-accent cursor-pointer py-1.5 focus-visible:ring-inset",
			style: {
				paddingLeft: `${level * 12 + 8}px`
			}
		}, ItemMedia({
			variant: "icon"
		}, lucideIcon("chevron-right", LucideChevronRight, {
			"aria-hidden": "true",
			class: "text-muted-foreground size-3 transition-transform in-aria-expanded:rotate-90"
		}), lucideIcon("folder", LucideFolder, {
			"aria-hidden": "true",
			class: "text-muted-foreground group-hover/item:text-foreground size-3.5"
		})), ItemTitle({
			class: "text-sm"
		}, item.name))), CollapsibleContent({
			class: "data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down overflow-hidden motion-reduce:animate-none"
		}, el("div", {
			class: "flex flex-col gap-0.5 ps-1.5 pt-0.5"
		}, item.items.map(child => TreeItem({
			item: child,
			level: level + 1,
			selectedId: selectedId,
			onSelect: onSelect
		})))));
	}
	return Item({
		class: "group/item hover:bg-accent data-[active=true]:bg-accent cursor-pointer py-1.5",
		"data-active": () => String(selectedId() === item.name),
		style: {
			paddingLeft: `${level * 12 + 9}px`
		},
		onclick: () => onSelect?.(item.name)
	}, ItemMedia({
		variant: "icon"
	}, lucideIcon("file", LucideFile, {
		"aria-hidden": "true",
		class: "text-muted-foreground group-hover/item:text-foreground group-data-[active=true]/item:text-foreground size-4"
	})), ItemTitle({
		class: "text-secondary-foreground group-hover/item:text-foreground group-data-[active=true]/item:text-foreground text-sm"
	}, item.name), ItemActions({
		class: "-mr-2 ml-auto gap-0 opacity-0 transition-opacity group-hover/item:opacity-100 group-data-[active=true]/item:opacity-100"
	}, Button({
		size: "icon-xs",
		variant: "ghost"
	}, lucideIcon("download", LucideDownload, {
		"aria-hidden": "true"
	})), Button({
		variant: "ghost",
		size: "icon-xs"
	}, lucideIcon("trash", LucideTrash, {
		"aria-hidden": "true"
	}))));
}
export default function Pattern() {
	const s = state({
		selectedId: null
	});
	return el("div", {
		class: "min-h-64 w-72"
	}, Card({
		size: "sm",
		class: "gap-1 p-1"
	}, CardHeader({
		class: "p-0"
	}, Tabs({
		defaultValue: "explorer"
	}, TabsList({
		class: "bg-accent h-8 w-full p-1"
	}, TabsTrigger({
		value: "explorer",
		class: "text-xs"
	}, "Explorer"), TabsTrigger({
		value: "outline",
		class: "text-xs"
	}, "Outline")))), CardContent({
		class: "p-0"
	}, el("div", {
		class: "flex flex-col gap-0.5"
	}, fileTree.map(item => TreeItem({
		item: item,
		selectedId: () => s.selectedId,
		onSelect: value => {
			s.selectedId = value;
		}
	}))))));
}
