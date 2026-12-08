// Ported from ReUI's c-sortable-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { toast } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { FileText, GripVertical, Image, Music, Video } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultItems = [{
	id: "1",
	title: "Product Demo",
	description: "Main product image",
	type: "image",
	size: "2.4 MB"
}, {
	id: "2",
	title: "Product Specification",
	description: "Technical details document",
	type: "document",
	size: "1.2 MB"
}, {
	id: "3",
	title: "Product Demo Video",
	description: "How to use the product",
	type: "video",
	size: "15.7 MB"
}, {
	id: "4",
	title: "Product Audio Guide",
	description: "Audio instructions",
	type: "audio",
	size: "8.3 MB"
}, {
	id: "5",
	title: "Product Specification",
	description: "Additional product view",
	type: "image",
	size: "3.1 MB"
}];
const getTypeIcon = type => {
	switch (type) {
		case "image":
			return lucideIcon("image", Image, {
				class: "h-4 w-4"
			});
		case "document":
			return lucideIcon("file-text", FileText, {
				class: "h-4 w-4"
			});
		case "audio":
			return lucideIcon("music", Music, {
				class: "h-4 w-4"
			});
		case "video":
			return lucideIcon("video", Video, {
				class: "h-4 w-4"
			});
	}
};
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
	}
};
export default function Pattern() {
	const s = state({
		items: defaultItems
	});
	const handleValueChange = newItems => {
		s.items = newItems;

		// Show toast with new order
		toast.success("Items reordered successfully!", {
			description: newItems.map((item, index) => `${index + 1}. ${item.title}`).join(", ")
		});
	};
	const getItemValue = item => item.id;
	return el("div", {
		class: "mx-auto w-full max-w-xl space-y-8 p-6"
	}, Sortable({
		value: () => s.items,
		onValueChange: handleValueChange,
		getItemValue: getItemValue,
		strategy: "vertical",
		class: "space-y-2"
	}, list(() => s.items, item => item.id, item => SortableItem({
		value: item.id
	}, el("div", {
		class: "bg-background border-border hover:bg-accent/50 rounded-md flex cursor-pointer items-center gap-3 border p-3 transition-colors",
		onclick: () => {}
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "h-4 w-4"
	})), el("div", {
		class: "text-muted-foreground flex items-center gap-2"
	}, getTypeIcon(item.type)), el("div", {
		class: "min-w-0 flex-1"
	}, el("h4", {
		class: "truncate text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground truncate text-xs"
	}, item.description)), el("div", {
		class: "flex items-center gap-2"
	}, Badge({
		variant: getTypeColor(item.type)
	}, item.type), el("span", {
		class: "text-muted-foreground text-xs"
	}, item.size)))))));
}
