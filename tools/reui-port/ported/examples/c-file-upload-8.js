// Ported from ReUI's c-file-upload-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, cn, Progress, toast } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { CircleAlert as LucideCircleAlert, CircleX as LucideCircleX, CloudUpload as LucideCloudUpload, GripVertical as LucideGripVertical, Image as LucideImage, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const DEFAULT_IMAGES = [6, 7, 8, 9, 10].map((random, index) => ({
	id: `default-${index + 1}`,
	src: `https://picsum.photos/1000/800?grayscale&random=${random}`,
	alt: `Product view ${index + 1}`,
	type: "default"
}));

// This example's own size format: one decimal, with a space.
const formatBytes = (bytes) => {
	if(bytes === 0) {
		return "0 Bytes";
	}

	const sizes = ["Bytes", "KB", "MB", "GB"];
	const index = Math.floor(Math.log(bytes) / Math.log(1024));

	return `${parseFloat((bytes / 1024 ** index).toFixed(1))} ${sizes[index]}`;
};

const stop = (event) => {
	event.preventDefault();
	event.stopPropagation();
};

const createSortableImage = (imageFile) => ({
	id: imageFile.id,
	src: imageFile.preview,
	alt: imageFile.file.name,
	type: "uploaded"
});

export default function Pattern({
	maxFiles = 5,
	maxSize = 10 * 1024 * 1024, // 10MB
	accept = "image/*",
	className,
	onImagesChange,
	onUploadComplete
} = {}) {
	const s = state({
		images: [],
		isDragging: false,
		errors: [],
		allImages: DEFAULT_IMAGES
	});
	const timers = new Set();

	onDispose(() => timers.forEach((timer) => clearInterval(timer)));

	const validateFile = (file) => {
		if(!file.type.startsWith("image/")) {
			return "File must be an image";
		}

		if(file.size > maxSize) {
			return `File size must be less than ${(maxSize / 1024 / 1024).toFixed(1)}MB`;
		}

		if(s.images.length >= maxFiles) {
			return `Maximum ${maxFiles} files allowed`;
		}

		return null;
	};

	const simulateUpload = (imageFile) => {
		const tick = { progress: 0 };
		const interval = setInterval(() => {
			tick.progress += Math.random() * 20;

			if(tick.progress >= 100) {
				clearInterval(interval);
				timers.delete(interval);
				s.images = s.images.map((image) => (image.id === imageFile.id ? Object.assign({}, image, { progress: 100, status: "completed" }) : image));

				if(onUploadComplete && s.images.every((image) => image.status === "completed")) {
					onUploadComplete(s.images);
				}
			} else {
				s.images = s.images.map((image) => (image.id === imageFile.id ? Object.assign({}, image, { progress: tick.progress }) : image));
			}
		}, 100);

		timers.add(interval);
	};

	const addImages = (files) => {
		const checked = Array.from(files).map((file) => ({ file, error: validateFile(file) }));
		const newErrors = checked.filter((entry) => entry.error).map((entry) => `${entry.file.name}: ${entry.error}`);
		const newImages = checked.filter((entry) => !entry.error).map((entry) => ({
			id: `${Date.now()}-${Math.random()}`,
			file: entry.file,
			preview: URL.createObjectURL(entry.file),
			progress: 0,
			status: "uploading"
		}));

		if(newErrors.length > 0) {
			s.errors = s.errors.concat(newErrors);
		}

		if(newImages.length > 0) {
			s.images = s.images.concat(newImages);

			if(onImagesChange) {
				onImagesChange(s.images);
			}

			s.allImages = s.allImages.concat(newImages.map(createSortableImage));
			newImages.forEach(simulateUpload);
		}
	};

	const removeImage = (id) => {
		s.allImages = s.allImages.filter((image) => image.id !== id);

		const uploaded = s.images.find((image) => image.id === id);

		if(uploaded) {
			URL.revokeObjectURL(uploaded.preview);
			s.images = s.images.filter((image) => image.id !== id);
		}
	};

	// Like ReUI, the picker is a throwaway input that is never in the page.
	const openFileDialog = () => {
		const input = document.createElement("input");

		input.type = "file";
		input.multiple = true;
		input.accept = accept;
		input.onchange = (event) => {
			if(event.target.files) {
				addImages(event.target.files);
			}
		};
		input.click();
	};

	const errors = () => s.errors.map((text, index) => ({ index, text }));

	return el("div", {
		class: cn("w-full max-w-4xl", className)
	}, el("div", {
		class: "mb-4 text-center"
	}, el("p", {
		class: "text-muted-foreground text-sm"
	}, "Upload up to ", maxFiles, " images (JPG, PNG, GIF, WebP, max", " ", formatBytes(maxSize), " each). ", el("br"), "Drag and drop images to reorder.", when(() => s.images.length > 0, () => () => ` ${s.images.length}/${maxFiles} uploaded.`))), el("div", {
		class: "mb-6"
	}, Sortable({
		value: () => s.allImages.map((item) => item.id),
		onValueChange: (newItemIds) => {
			s.allImages = newItemIds
				.map((itemId) => s.allImages.find((image) => image.id === itemId) || null)
				.filter((item) => item !== null);
			toast.success("Images reordered successfully!", {
				duration: 3000
			});
		},
		getItemValue: (item) => item,
		strategy: "grid",
		class: "grid auto-rows-fr grid-cols-5 gap-2.5"
	}, list(() => s.allImages, (item) => item.id, (item) => SortableItem({
		value: item.id
	}, el("div", {
		class: "bg-accent/50 group/item border-border hover:bg-accent/70 relative flex shrink-0 items-center justify-center rounded-md border shadow-none transition-all duration-200 hover:z-10 data-[dragging=true]:z-50"
	}, el("img", {
		src: item.src,
		class: "pointer-events-none h-[120px] w-full rounded-md object-cover",
		alt: item.alt
	}), SortableItemHandle({
		class: "absolute start-2 top-2 cursor-grab opacity-0 group-hover/item:opacity-100 active:cursor-grabbing"
	}, Button({
		variant: "outline",
		size: "icon",
		class: "size-6 rounded-full dark:bg-zinc-800 hover:dark:bg-zinc-700"
	}, lucideIcon("grip-vertical", LucideGripVertical, {
		class: "size-3.5"
	}))), Button({
		onclick: () => removeImage(item.id),
		variant: "outline",
		size: "icon",
		class: "absolute end-2 top-2 size-6 rounded-full opacity-0 shadow-sm group-hover/item:opacity-100 dark:bg-zinc-800 hover:dark:bg-zinc-700"
	}, lucideIcon("x", LucideX, {
		class: "size-3.5"
	}))))))), Card({
		class: () => cn("rounded-md border-dashed shadow-none transition-colors", s.isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50"),
		ondragenter: (event) => {
			stop(event);
			s.isDragging = true;
		},
		ondragleave: (event) => {
			stop(event);
			s.isDragging = false;
		},
		ondragover: stop,
		ondrop: (event) => {
			stop(event);
			s.isDragging = false;

			if(event.dataTransfer.files.length > 0) {
				addImages(event.dataTransfer.files);
			}
		}
	}, CardContent({
		class: "text-center"
	}, el("div", {
		class: "border-border mx-auto mb-3 flex size-[32px] items-center justify-center rounded-full border"
	}, lucideIcon("cloud-upload", LucideCloudUpload, {
		class: "size-4"
	})), el("h3", {
		class: "text-foreground mb-0.5 text-sm font-medium"
	}, "Choose a file or drag & drop here."), el("span", {
		class: "text-secondary-foreground mb-3 block text-xs font-normal"
	}, "JPEG, PNG, up to ", formatBytes(maxSize), "."), Button({
		size: "sm",
		onclick: openFileDialog
	}, "Browse File"))), when(() => s.images.length > 0, () => el("div", {
		class: "mt-6 space-y-3"
	}, list(() => s.images, (image) => image.id, (image) => Card({
		class: "rounded-md shadow-none"
	}, CardContent({
		class: "flex items-center gap-2 p-2.5"
	}, el("div", {
		class: "border-border flex size-[32px] shrink-0 items-center justify-center rounded-md border"
	}, lucideIcon("image", LucideImage, {
		class: "text-muted-foreground size-4"
	})), el("div", {
		class: "flex w-full flex-col gap-1.5"
	}, el("div", {
		class: "-mt-2 flex w-full items-center justify-between gap-2.5"
	}, el("div", {
		class: "flex items-center gap-2.5"
	}, el("span", {
		class: "text-foreground text-xs leading-none font-medium"
	}, image.file.name), el("span", {
		class: "text-muted-foreground text-xs leading-none font-normal"
	}, formatBytes(image.file.size)), when(() => image.status === "uploading", () => el("p", {
		class: "text-muted-foreground text-xs"
	}, "Uploading... ", () => Math.round(image.progress), "%"))), Button({
		onclick: () => removeImage(image.id),
		variant: "ghost",
		size: "icon",
		class: "size-6"
	}, lucideIcon("circle-x", LucideCircleX, {
		class: "size-3.5"
	}))), Progress({
		value: () => image.progress,
		class: cn("h-1 transition-all duration-300", "[&>div]:bg-zinc-950 dark:[&>div]:bg-zinc-50")
	}))))))), when(() => s.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))));
}
