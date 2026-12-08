// Ported from ReUI's c-sortable-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { GripVertical, Image } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultImages = [{
	id: "1",
	name: "hero-banner.jpg",
	dimensions: "1920×1080",
	size: "2.4 MB"
}, {
	id: "2",
	name: "product-shot.png",
	dimensions: "800×600",
	size: "1.8 MB"
}, {
	id: "3",
	name: "team-photo.jpg",
	dimensions: "1200×800",
	size: "3.2 MB"
}, {
	id: "4",
	name: "logo-dark.svg",
	dimensions: "240×60",
	size: "12 KB"
}, {
	id: "5",
	name: "og-image.png",
	dimensions: "1200×630",
	size: "890 KB"
}, {
	id: "6",
	name: "favicon.ico",
	dimensions: "32×32",
	size: "4 KB"
}];
export default function Pattern() {
	const s = state({
		images: defaultImages
	});
	return el("div", {
		class: "mx-auto w-full max-w-md"
	}, Frame({
		spacing: "xs"
	}, FrameHeader(FrameTitle("Media Library"), FrameDescription("Drag to reorder display priority")), FramePanel({
		class: "p-2!"
	}, Sortable({
		value: () => s.images,
		onValueChange: value => {
			s.images = value;
		},
		getItemValue: item => item.id,
		strategy: "grid",
		class: "grid grid-cols-3 gap-2"
	}, list(() => s.images, image => image.id, image => SortableItem({
		value: image.id
	}, el("div", {
		class: "bg-muted group rounded-lg relative flex flex-col items-center justify-center gap-2 border p-4"
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground absolute top-1.5 right-1.5 opacity-0 transition-opacity group-hover:opacity-100"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "size-3.5"
	})), lucideIcon("image", Image, {
		class: "text-muted-foreground size-5"
	}), el("div", {
		class: "w-full text-center"
	}, el("p", {
		class: "truncate text-xs font-medium"
	}, image.name), el("p", {
		class: "text-muted-foreground text-[10px]"
	}, image.dimensions, " · ", image.size)))))))));
}
