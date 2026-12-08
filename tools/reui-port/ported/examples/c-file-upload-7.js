// Ported from ReUI's c-file-upload-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, Card, CardContent, cn, Progress } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { CircleAlert as LucideCircleAlert, CircleX as LucideCircleX, CloudUpload as LucideCloudUpload, Image as LucideImage, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const DEFAULT_IMAGES = [{
	id: "default-1",
	src: "https://picsum.photos/1000/800?grayscale&random=4",
	alt: "Product view 1"
}, {
	id: "default-2",
	src: "https://picsum.photos/1000/800?grayscale&random=5",
	alt: "Product view 2"
}, {
	id: "default-3",
	src: "https://picsum.photos/1000/800?grayscale&random=6",
	alt: "Product view 3"
}, {
	id: "default-4",
	src: "https://picsum.photos/1000/800?grayscale&random=7",
	alt: "Product view 4"
}];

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

export default function Pattern({
	maxFiles = 10,
	maxSize = 2 * 1024 * 1024, // 2MB
	accept = "image/*",
	className,
	onImagesChange,
	onUploadComplete
} = {}) {
	const s = state({
		images: [],
		isDragging: false,
		errors: [],
		visibleDefaultImages: DEFAULT_IMAGES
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

			newImages.forEach(simulateUpload);
		}
	};

	const removeImage = (id) => {
		// A default image only leaves the visible defaults.
		if(id.startsWith("default-")) {
			s.visibleDefaultImages = s.visibleDefaultImages.filter((image) => image.id !== id);
			return;
		}

		const image = s.images.find((entry) => entry.id === id);

		if(image) {
			URL.revokeObjectURL(image.preview);
		}

		s.images = s.images.filter((entry) => entry.id !== id);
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
	const imageCard = (image, src, alt, buttonClass) => Card({
		class: "bg-accent/50 group/item relative flex shrink-0 items-center justify-center rounded-md p-0 shadow-none"
	}, el("img", {
		src,
		class: "h-[120px] w-full rounded-md object-cover",
		alt
	}), Button({
		onclick: () => removeImage(image.id),
		variant: "outline",
		size: "icon",
		class: buttonClass
	}, lucideIcon("x", LucideX, {
		class: "size-3.5"
	})));

	return el("div", {
		class: cn("w-full max-w-4xl", className)
	}, el("div", {
		class: "mb-6"
	}, el("div", {
		class: "grid grid-cols-4 gap-2.5"
	}, list(() => s.visibleDefaultImages, (image) => image.id, (image) => imageCard(image, image.src, image.alt, "absolute end-1 top-1 size-6 rounded-full opacity-0 shadow-sm group-hover/item:opacity-100 dark:bg-zinc-800 hover:dark:bg-zinc-700"))), when(() => s.images.length > 0, () => el("div", {
		class: "mt-4 grid grid-cols-4 gap-2.5"
	}, list(() => s.images, (image) => image.id, (image) => imageCard(image, image.preview, () => `Product view ${s.images.findIndex((entry) => entry.id === image.id) + 1}`, "absolute end-2 top-2 size-6 rounded-full opacity-0 shadow-sm group-hover/item:opacity-100 dark:bg-zinc-800 hover:dark:bg-zinc-700"))))), Card({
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
		class: "text-foreground mb-0.5 text-sm font-semibold"
	}, "Choose a file or drag & drop here."), el("span", {
		class: "text-secondary-foreground mb-3 block text-xs font-normal"
	}, "JPEG, PNG, up to ", formatBytes(maxSize), "."), Button({
		size: "sm",
		onclick: openFileDialog
	}, "Browse File"))), when(() => s.images.length > 0, () => el("div", {
		class: "mt-6 space-y-3"
	}, list(() => s.images, (image) => image.id, (image) => Card({
		class: "rounded-md p-0 shadow-none"
	}, CardContent({
		class: "flex items-center gap-2 p-3"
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
