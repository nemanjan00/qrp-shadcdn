// Ported from ReUI's c-file-upload-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, cn, createFileUpload, formatBytes, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { CircleAlert as LucideCircleAlert, CloudUpload as LucideCloudUpload, FileArchive as LucideFileArchive, FileSpreadsheet as LucideFileSpreadsheet, FileText as LucideFileText, Headphones as LucideHeadphones, Image as LucideImage, RefreshCw as LucideRefreshCw, Trash2 as LucideTrash2, Upload as LucideUpload, Video as LucideVideo, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// Default files, as already uploaded ones.
const defaultFiles = [{
	id: "default-card-1",
	name: "intro.zip",
	size: 252846,
	type: "application/zip",
	url: "/media/files/intro.zip"
}, {
	id: "default-card-2",
	name: "image-01.jpg",
	size: 1536000,
	type: "image/jpeg",
	url: "https://picsum.photos/1000/800?grayscale&random=3"
}, {
	id: "default-card-3",
	name: "audio.mp3",
	size: 1536000,
	type: "audio/mpeg",
	url: "/media/files/audio.mp3"
}];

const RING = 2 * Math.PI * 20;

const getFileIcon = (file) => {
	const type = file.type;

	if(type.startsWith("image/")) {
		return lucideIcon("image", LucideImage, { class: "text-muted-foreground size-4" });
	}

	if(type.startsWith("video/")) {
		return lucideIcon("video", LucideVideo);
	}

	if(type.startsWith("audio/")) {
		return lucideIcon("headphones", LucideHeadphones, { class: "size-6" });
	}

	if(type.includes("pdf") || type.includes("word") || type.includes("doc")) {
		return lucideIcon("file-text", LucideFileText, { class: "size-6" });
	}

	if(type.includes("excel") || type.includes("sheet")) {
		return lucideIcon("file-spreadsheet", LucideFileSpreadsheet, { class: "size-6" });
	}

	if(type.includes("zip") || type.includes("rar")) {
		return lucideIcon("file-archive", LucideFileArchive, { class: "size-6" });
	}

	return lucideIcon("file-text", LucideFileText);
};

// One simulated upload tick: 5-25% more; on reaching 100% it fails 10% of the time.
const advance = (file) => {
	if(file.status !== "uploading") {
		return file;
	}

	const progress = Math.min(file.progress + Math.random() * 20 + 5, 100);

	if(progress >= 100) {
		const shouldFail = Math.random() < 0.1;

		return Object.assign({}, file, {
			progress: 100,
			status: shouldFail ? "error" : "completed",
			error: shouldFail ? "Upload failed. Please try again." : undefined
		});
	}

	return Object.assign({}, file, { progress });
};

const ring = (fileItem, trackClass, barClass) => el("svg", {
	class: "size-12 -rotate-90",
	viewBox: "0 0 48 48"
}, el("circle", {
	cx: "24",
	cy: "24",
	r: "20",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "3",
	class: trackClass
}), el("circle", {
	cx: "24",
	cy: "24",
	r: "20",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "3",
	"stroke-dasharray": `${RING}`,
	"stroke-dashoffset": () => `${RING * (1 - fileItem.progress / 100)}`,
	class: barClass,
	"stroke-linecap": "round"
}));

export default function Pattern({
	maxFiles = 10,
	maxSize = 50 * 1024 * 1024, // 50MB
	accept = "*",
	multiple = true,
	className,
	onFilesChange,
	simulateUpload = true
} = {}) {
	const s = state({
		uploadFiles: defaultFiles.map((file) => ({
			id: file.id,
			file: { id: file.id, name: file.name, size: file.size, type: file.type },
			preview: file.url,
			progress: 100,
			status: "completed"
		}))
	});
	const upload = createFileUpload({
		maxFiles,
		maxSize,
		accept,
		multiple,
		initialFiles: defaultFiles,
		// Keep the status and progress of files already listed; new ones start uploading.
		onFilesChange: (newFiles) => {
			s.uploadFiles = newFiles.map((file) => {
				const existing = s.uploadFiles.find((entry) => entry.id === file.id);

				return existing
					? Object.assign({}, existing, { file: file.file, id: file.id, preview: file.preview })
					: { file: file.file, id: file.id, preview: file.preview, progress: 0, status: "uploading" };
			});

			if(onFilesChange) {
				onFilesChange(s.uploadFiles);
			}
		}
	});

	if(simulateUpload) {
		const interval = setInterval(() => {
			if(s.uploadFiles.some((file) => file.status === "uploading")) {
				s.uploadFiles = s.uploadFiles.map(advance);
			}
		}, 500);

		onDispose(() => clearInterval(interval));
	}

	const retryUpload = (fileId) => {
		s.uploadFiles = s.uploadFiles.map((file) => (file.id === fileId ? Object.assign({}, file, { progress: 0, status: "uploading", error: undefined }) : file));
	};
	const errors = () => upload.state.errors.map((text, index) => ({ index, text }));

	const preview = (fileItem) => (fileItem.file.type.startsWith("image/") && fileItem.preview ? [el("img", {
		src: fileItem.preview,
		alt: fileItem.file.name,
		class: "h-full w-full object-cover"
	}), when(() => fileItem.status === "uploading", () => el("div", {
		class: "absolute inset-0 flex items-center justify-center bg-black/50"
	}, el("div", {
		class: "relative"
	}, ring(fileItem, "text-muted/60", "text-white transition-all duration-300"))))] : el("div", {
		class: "text-muted-foreground/80 flex h-full items-center justify-center"
	}, when(() => fileItem.status === "uploading", () => el("div", {
		class: "relative"
	}, ring(fileItem, "text-muted-foreground/20", "text-primary transition-all duration-300"), el("div", {
		class: "absolute inset-0 flex items-center justify-center"
	}, getFileIcon(fileItem.file))), () => el("div", {
		class: "text-4xl"
	}, getFileIcon(fileItem.file)))));

	const card = (fileItem) => el("div", {
		class: "group/item relative"
	}, Button({
		onclick: () => upload.removeFile(fileItem.id),
		variant: "outline",
		size: "icon",
		class: "absolute -end-2 -top-2 z-10 size-6 rounded-full opacity-0 transition-opacity group-hover/item:opacity-100 dark:bg-zinc-800 hover:dark:bg-zinc-700"
	}, lucideIcon("x", LucideX, {
		class: "size-3.5"
	})), el("div", {
		class: "bg-card rounded-lg relative overflow-hidden border transition-colors"
	}, el("div", {
		class: "bg-muted border-border relative aspect-square border-b"
	}, preview(fileItem)), el("div", {
		class: "p-3"
	}, el("div", {
		class: "space-y-1"
	}, el("p", {
		class: "truncate text-sm font-medium"
	}, fileItem.file.name), el("div", {
		class: "relative flex items-center justify-between gap-2"
	}, el("span", {
		class: "text-muted-foreground text-xs"
	}, formatBytes(fileItem.file.size)), when(() => fileItem.status === "error" && fileItem.error, () => TooltipProvider(Tooltip(TooltipTrigger({
		// The stock trigger keeps its child's data-slot; Radix's asChild merge gives it the trigger's.
		"data-slot": "tooltip-trigger"
	}, Button({
		onclick: () => retryUpload(fileItem.id),
		variant: "ghost",
		size: "icon",
		class: "text-destructive hover:bg-destructive/10 hover:text-destructive absolute end-0 -top-1.25 size-6"
	}, lucideIcon("refresh-cw", LucideRefreshCw, {
		class: "size-3 opacity-100"
	}))), TooltipContent("Upload failed. Retry")))))))));

	return el("div", {
		class: cn("w-full space-y-4", className)
	}, el("div", Object.assign({
		class: () => cn("rounded-lg relative border border-dashed p-6 text-center transition-colors", upload.state.isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50")
	}, upload.dropzoneProps()), upload.input({
		class: "sr-only"
	}), el("div", {
		class: "flex flex-col items-center gap-4"
	}, el("div", {
		class: () => cn("bg-muted flex h-12 w-12 items-center justify-center rounded-full transition-colors", upload.state.isDragging ? "border-primary bg-primary/10" : "border-muted-foreground/25")
	}, lucideIcon("upload", LucideUpload, {
		class: "text-muted-foreground h-5 w-5"
	})), el("div", {
		class: "space-y-2"
	}, el("p", {
		class: "text-sm font-medium"
	}, "Drop files here or", " ", el("button", {
		type: "button",
		onclick: upload.openFileDialog,
		class: "text-primary cursor-pointer underline-offset-4 hover:underline"
	}, "browse files")), el("p", {
		class: "text-muted-foreground text-xs"
	}, "Maximum file size: ", formatBytes(maxSize), " • Maximum files:", " ", maxFiles)))), when(() => s.uploadFiles.length > 0, () => el("div", {
		class: "space-y-4"
	}, el("div", {
		class: "flex items-center justify-between"
	}, el("h3", {
		class: "text-sm font-medium"
	}, "Files (", () => s.uploadFiles.length, ")"), el("div", {
		class: "flex gap-2"
	}, Button({
		onclick: upload.openFileDialog,
		variant: "outline",
		size: "sm"
	}, lucideIcon("cloud-upload", LucideCloudUpload), "Add files"), Button({
		onclick: upload.clearFiles,
		variant: "outline",
		size: "sm"
	}, lucideIcon("trash-2", LucideTrash2), "Remove all"))), el("div", {
		class: "grid grid-cols-1 gap-4 sm:grid-cols-4 lg:grid-cols-6"
	}, list(() => s.uploadFiles, (fileItem) => fileItem.id, card)))), when(() => upload.state.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))));
}
