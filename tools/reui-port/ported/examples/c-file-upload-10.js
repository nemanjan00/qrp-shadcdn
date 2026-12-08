// Ported from ReUI's c-file-upload-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, cn, createFileUpload } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { CircleAlert as LucideCircleAlert, CloudUpload as LucideCloudUpload, Image as LucideImage, Upload as LucideUpload, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// The default cover, as an already uploaded file.
const defaultCoverImage = {
	id: "default-cover",
	name: "cover-image.jpg",
	size: 2048000,
	type: "image/jpeg",
	url: "https://picsum.photos/1000/800?grayscale&random=3"
};

const RING = 2 * Math.PI * 28;

const GUIDELINES = [
	"• Use high-quality images with good lighting and composition",
	"• Recommended aspect ratio: 21:9 (ultrawide) for best results",
	"• Avoid images with important content near the edges",
	"• Supported formats: JPG, PNG, WebP"
];

export default function Pattern({
	maxSize = 5 * 1024 * 1024, // 5MB default
	accept = "image/*",
	className,
	onImageChange
} = {}) {
	const s = state({
		coverImage: {
			id: defaultCoverImage.id,
			file: defaultCoverImage,
			preview: defaultCoverImage.url
		},
		imageLoading: true,
		uploadProgress: 0,
		isUploading: false,
		uploadError: null
	});
	const timers = new Set();

	onDispose(() => timers.forEach((timer) => clearInterval(timer)));

	// 5-15% every 200ms; once full it fails 10% of the time.
	const simulateUpload = () => {
		const interval = setInterval(() => {
			if(s.uploadProgress >= 100) {
				clearInterval(interval);
				timers.delete(interval);
				s.isUploading = false;

				if(Math.random() < 0.1) {
					s.uploadError = "Upload failed. Please try again.";
					s.uploadProgress = 0;
				} else {
					s.uploadProgress = 100;
				}

				return;
			}

			s.uploadProgress = Math.min(s.uploadProgress + Math.random() * 10 + 5, 100);
		}, 200);

		timers.add(interval);
	};

	const upload = createFileUpload({
		maxFiles: 1,
		maxSize,
		accept,
		multiple: false,
		onFilesChange: (files) => {
			if(files.length > 0) {
				s.imageLoading = true;
				s.isUploading = true;
				s.uploadProgress = 0;
				s.uploadError = null;
				s.coverImage = files[0];

				if(onImageChange) {
					onImageChange(files[0].file);
				}

				simulateUpload();
			}
		}
	});

	const removeCoverImage = () => {
		s.coverImage = null;
		s.imageLoading = false;
		s.isUploading = false;
		s.uploadProgress = 0;
		s.uploadError = null;

		if(onImageChange) {
			onImageChange(null);
		}
	};

	const retryUpload = () => {
		if(s.coverImage) {
			s.uploadError = null;
			s.isUploading = true;
			s.uploadProgress = 0;
			simulateUpload();
		}
	};

	const hasImage = () => Boolean(s.coverImage && s.coverImage.preview);
	const errors = () => upload.state.errors.map((text, index) => ({ index, text }));

	const cover = () => el("div", {
		class: "relative aspect-21/9 w-full"
	}, when(() => s.imageLoading, () => el("div", {
		class: "bg-muted absolute inset-0 flex animate-pulse items-center justify-center"
	}, el("div", {
		class: "text-muted-foreground flex flex-col items-center gap-2"
	}, lucideIcon("image", LucideImage, {
		class: "size-5"
	}), el("span", {
		class: "text-sm"
	}, "Loading image...")))), el("img", {
		src: () => s.coverImage.preview,
		alt: "Cover",
		class: () => cn("h-full w-full object-cover transition-opacity duration-300", s.imageLoading ? "opacity-0" : "opacity-100"),
		onload: () => {
			s.imageLoading = false;
		},
		onerror: () => {
			s.imageLoading = false;
		}
	}), el("div", {
		class: "absolute inset-0 bg-black/0 transition-all duration-200 group-hover:bg-black/40"
	}), el("div", {
		class: "absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100"
	}, el("div", {
		class: "flex gap-2"
	}, Button({
		onclick: upload.openFileDialog,
		size: "sm",
		variant: "outline"
	}, lucideIcon("upload", LucideUpload), "Change Cover"), Button({
		onclick: removeCoverImage,
		size: "sm"
	}, lucideIcon("x", LucideX), "Remove"))), when(() => s.isUploading, () => el("div", {
		class: "absolute inset-0 flex items-center justify-center bg-black/40"
	}, el("div", {
		class: "relative"
	}, el("svg", {
		class: "size-16 -rotate-90",
		viewBox: "0 0 64 64"
	}, el("circle", {
		cx: "32",
		cy: "32",
		r: "28",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "4",
		class: "text-white/20"
	}), el("circle", {
		cx: "32",
		cy: "32",
		r: "28",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "4",
		"stroke-dasharray": `${RING}`,
		"stroke-dashoffset": () => `${RING * (1 - s.uploadProgress / 100)}`,
		class: "text-white transition-all duration-300",
		"stroke-linecap": "round"
	})), el("div", {
		class: "absolute inset-0 flex items-center justify-center"
	}, el("span", {
		class: "text-sm font-medium text-white"
	}, () => Math.round(s.uploadProgress), "%"))))));

	const empty = () => el("div", {
		class: "flex aspect-21/9 w-full cursor-pointer flex-col items-center justify-center gap-4 p-8 text-center",
		onclick: upload.openFileDialog
	}, el("div", {
		class: "bg-primary/10 rounded-full p-4"
	}, lucideIcon("cloud-upload", LucideCloudUpload, {
		class: "text-primary size-8"
	})), el("div", {
		class: "space-y-2"
	}, el("h3", {
		class: "text-lg font-semibold"
	}, "Upload Cover Image"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Drag and drop an image here, or click to browse"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "Recommended size: 1200x514px • Max size: 5MB")), Button({
		variant: "outline",
		size: "sm"
	}, lucideIcon("image", LucideImage), "Browse Files"));

	return el("div", {
		class: cn("w-full space-y-4", className)
	}, el("div", Object.assign({
		class: () => cn("group border-border rounded-xl relative overflow-hidden border transition-all duration-200", upload.state.isDragging ? "border-primary bg-primary/5 border-dashed" : hasImage() ? "border-border bg-background hover:border-primary/50" : "border-muted-foreground/25 bg-muted/30 hover:border-primary hover:bg-primary/5 border-dashed")
	}, upload.dropzoneProps()), upload.input({
		class: "sr-only"
	}), when(hasImage, cover, empty)), when(() => upload.state.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))), when(() => s.uploadError, (uploadError) => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("Upload failed"), AlertDescription(el("p", {}, uploadError), Button({
		onclick: retryUpload,
		size: "sm"
	}, "Retry Upload")))), el("div", {
		class: "bg-muted/50 rounded-lg p-4"
	}, el("h4", {
		class: "mb-2 text-sm font-medium"
	}, "Cover Image Guidelines"), el("ul", {
		class: "text-muted-foreground space-y-1 text-xs"
	}, GUIDELINES.map((line) => el("li", {}, line)))));
}
