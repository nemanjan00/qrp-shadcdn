// Ported from ReUI's c-file-upload-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state, when } from "@nemanjan00/qrp";
import { Button, cn, createFileUpload, Dialog, DialogContent, DialogHeader, DialogTitle, formatBytes, Spinner } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { CircleAlert as LucideCircleAlert, Image as LucideImage, Upload as LucideUpload, X as LucideX, ZoomIn as LucideZoomIn } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// Default images, as already uploaded files.
const defaultImages = [{
	id: "default-1",
	name: "avatar-1.png",
	size: 44608,
	type: "image/png",
	url: "https://picsum.photos/1000/800?random=1"
}, {
	id: "default-2",
	name: "avatar-2.png",
	size: 42144,
	type: "image/png",
	url: "https://picsum.photos/1000/800?random=2"
}, {
	id: "default-3",
	name: "avatar-2.png",
	size: 42144,
	type: "image/png",
	url: "https://picsum.photos/1000/800?random=3"
}];

const isImage = (file) => file.type.startsWith("image/");

export default function Pattern({
	maxFiles = 10,
	maxSize = 5 * 1024 * 1024, // 5MB
	accept = "image/*",
	multiple = true,
	className,
	onFilesChange
} = {}) {
	const s = state({
		selectedImage: null,
		loadingImages: {},
		isPreviewLoading: false
	});
	const upload = createFileUpload({
		maxFiles,
		maxSize,
		accept,
		multiple,
		initialFiles: defaultImages,
		onFilesChange
	});
	const files = () => upload.state.files;
	const errors = () => upload.state.errors.map((text, index) => ({ index, text }));
	const loading = (id) => s.loadingImages[id] !== false;

	const tile = (fileItem) => el("div", {
		class: "group/item relative aspect-square"
	}, isImage(fileItem.file) && fileItem.preview ? [when(() => loading(fileItem.id), () => el("div", {
		class: "bg-muted/50 absolute inset-0 flex items-center justify-center rounded-lg border"
	}, Spinner({
		class: "text-muted-foreground size-6"
	}))), el("img", {
		src: fileItem.preview,
		alt: fileItem.file.name,
		onload: () => {
			s.loadingImages = Object.assign({}, s.loadingImages, { [fileItem.id]: false });
		},
		class: () => cn("h-full w-full rounded-lg border object-cover transition-all group-hover/item:scale-105", loading(fileItem.id) ? "opacity-0" : "opacity-100")
	})] : el("div", {
		class: "bg-muted flex h-full w-full items-center justify-center rounded-lg border"
	}, lucideIcon("image", LucideImage, {
		class: "text-muted-foreground h-8 w-8"
	})), el("div", {
		class: "absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover/item:opacity-100"
	}, fileItem.preview ? Button({
		onclick: () => {
			s.selectedImage = fileItem.preview;
			s.isPreviewLoading = true;
		},
		variant: "secondary",
		size: "icon",
		class: "size-7"
	}, lucideIcon("zoom-in", LucideZoomIn)) : null, Button({
		onclick: () => upload.removeFile(fileItem.id),
		variant: "secondary",
		size: "icon",
		class: "size-7"
	}, lucideIcon("x", LucideX))), el("div", {
		class: "absolute right-0 bottom-0 left-0 rounded-b-lg bg-black/70 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100"
	}, el("p", {
		class: "truncate text-xs font-medium"
	}, fileItem.file.name), el("p", {
		class: "text-xs text-gray-300"
	}, formatBytes(fileItem.file.size))));

	return el("div", {
		class: cn("w-full max-w-4xl", className)
	}, el("div", Object.assign({
		class: () => cn("relative rounded-lg border border-dashed p-8 text-center transition-colors", upload.state.isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50")
	}, upload.dropzoneProps()), upload.input({
		class: "sr-only"
	}), el("div", {
		class: "flex flex-col items-center gap-4"
	}, el("div", {
		class: () => cn("flex h-16 w-16 items-center justify-center rounded-full", upload.state.isDragging ? "bg-primary/10" : "bg-muted")
	}, lucideIcon("image", LucideImage, {
		class: () => cn("h-5 w-5", upload.state.isDragging ? "text-primary" : "text-muted-foreground")
	})), el("div", {
		class: "space-y-2"
	}, el("h3", {
		class: "text-lg font-semibold"
	}, "Upload images to gallery"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Drag and drop images here or click to browse"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "PNG, JPG, GIF up to ", formatBytes(maxSize), " each (max ", maxFiles, " ", "files)")), Button({
		onclick: upload.openFileDialog
	}, lucideIcon("upload", LucideUpload, {
		class: "h-4 w-4"
	}), "Select images"))), when(() => files().length > 0, () => el("div", {
		class: "mt-6 flex items-center justify-between"
	}, el("div", {
		class: "flex items-center gap-4"
	}, el("h4", {
		class: "text-sm font-medium"
	}, "Gallery (", () => files().length, "/", maxFiles, ")"), el("div", {
		class: "text-muted-foreground text-xs"
	}, "Total:", " ", () => formatBytes(files().reduce((total, file) => total + file.file.size, 0)))), Button({
		onclick: upload.clearFiles,
		variant: "outline",
		size: "sm"
	}, "Clear all"))), when(() => files().length > 0, () => el("div", {
		class: "mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4"
	}, list(files, (fileItem) => fileItem.id, tile))), when(() => upload.state.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))), Dialog({
		open: () => Boolean(s.selectedImage),
		onOpenChange: (open) => {
			if(!open) {
				s.selectedImage = null;
			}
		}
	}, DialogContent({
		class: "[&_[data-slot=dialog-close]]:text-muted-foreground [&_[data-slot=dialog-close]]:hover:text-foreground [&_[data-slot=dialog-close]]:bg-background w-full border-none bg-transparent p-0 shadow-none sm:max-w-xl [&_[data-slot=dialog-close]]:-end-7 [&_[data-slot=dialog-close]]:-top-7 [&_[data-slot=dialog-close]]:size-7 [&_[data-slot=dialog-close]]:rounded-full"
	}, DialogHeader({
		class: "sr-only"
	}, DialogTitle("Image Preview")), el("div", {
		class: "flex items-center justify-center"
	}, when(() => s.selectedImage, (selected) => [when(() => s.isPreviewLoading, () => el("div", {
		class: "absolute inset-0 flex items-center justify-center"
	}, Spinner({
		class: "size-8 text-white"
	}))), el("img", {
		src: selected,
		alt: "Preview",
		onload: () => {
			s.isPreviewLoading = false;
		},
		class: () => cn("h-full w-auto rounded-lg object-contain transition-opacity duration-300", s.isPreviewLoading ? "opacity-0" : "opacity-100")
	})])))));
}
