// Ported from ReUI's c-sortable-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { toast } from "@nemanjan00/qrp-shadcdn";
import { cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { GripVertical } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultGridItems = [{
	id: "1",
	title: "Hero Image",
	description: "Main banner image",
	type: "image",
	size: "2.4 MB",
	priority: "high"
}, {
	id: "2",
	title: "Product Specs",
	description: "Technical documentation",
	type: "document",
	size: "1.2 MB",
	priority: "medium"
}, {
	id: "3",
	title: "Demo Video",
	description: "Product demonstration",
	type: "video",
	size: "15.7 MB",
	priority: "high"
}, {
	id: "4",
	title: "Audio Guide",
	description: "Voice instructions",
	type: "audio",
	size: "8.3 MB",
	priority: "low"
}, {
	id: "5",
	title: "Gallery Photo 1",
	description: "Product view 1",
	type: "image",
	size: "3.1 MB",
	priority: "medium"
}, {
	id: "6",
	title: "Gallery Photo 2",
	description: "Product view 2",
	type: "image",
	size: "2.8 MB",
	priority: "medium"
}, {
	id: "7",
	title: "User Manual",
	description: "Installation guide",
	type: "document",
	size: "4.2 MB",
	priority: "high"
}, {
	id: "8",
	title: "Background Music",
	description: "Ambient soundtrack",
	type: "audio",
	size: "12.1 MB",
	priority: "low"
}, {
	id: "9",
	title: "Feature Highlight",
	description: "Key product features",
	type: "featured",
	size: "N/A",
	priority: "high"
}];
const getTypeColor = type => {
	switch (type) {
		case "image":
			return "primary-light";
		case "document":
			return "success-light";
		case "audio":
			return "destructive-light";
		case "video":
			return "info-light";
		case "featured":
			return "warning-light";
	}
};
const getItemSize = type => {
	switch (type) {
		case "featured":
			return "col-span-2 row-span-2";
		case "image":
		case "video":
			return "col-span-1 row-span-1";
		case "document":
		case "audio":
			return "col-span-1 row-span-1";
		default:
			return "col-span-1 row-span-1";
	}
};
export default function Pattern() {
	const s = state({
		items: defaultGridItems
	});
	const handleValueChange = newItems => {
		s.items = newItems;

		// Show toast with new order
		toast.success("Grid items reordered successfully!", {
			description: `New order: ${newItems.map((item, index) => `${index + 1}. ${item.title}`).join(", ")}`
		});
	};
	const getItemValue = item => item.id;
	return el("div", {
		class: "mx-auto w-full max-w-2xl space-y-6 p-4"
	}, Sortable({
		value: () => s.items,
		onValueChange: handleValueChange,
		getItemValue: getItemValue,
		strategy: "grid",
		class: "grid auto-rows-fr grid-cols-3 gap-3"
	}, list(() => s.items, item => item.id, item => SortableItem({
		value: item.id
	}, el("div", {
		class: cn("group bg-background border-border hover:bg-accent/50 rounded-md relative cursor-pointer border p-3 transition-colors", getItemSize(item.type), "flex min-h-[100px] flex-col"),
		onclick: () => {}
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground absolute end-1.5 top-2.5 z-10 opacity-0 transition-opacity group-hover:opacity-100"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "h-3.5 w-3.5"
	})), el("div", {
		class: "min-w-0 flex-1"
	}, el("h4", {
		class: "truncate text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground mt-0.5 truncate text-xs"
	}, item.description)), el("div", {
		class: "mt-2 flex items-center justify-between"
	}, Badge({
		variant: getTypeColor(item.type),
		size: "sm"
	}, item.type), item.type !== "featured" && el("span", {
		class: "text-muted-foreground text-xs"
	}, item.size)))))));
}
