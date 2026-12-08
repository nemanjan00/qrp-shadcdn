// Ported from ReUI's c-file-upload-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, cn, createFileUpload, formatBytes, Progress } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CircleAlert as LucideCircleAlert, FileArchive as LucideFileArchive, FileSpreadsheet as LucideFileSpreadsheet, FileText as LucideFileText, Headphones as LucideHeadphones, Image as LucideImage, RefreshCw as LucideRefreshCw, Upload as LucideUpload, Video as LucideVideo, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// Default images, as already uploaded files.
const defaultImages = [{
	id: "default-3",
	name: "image-1.png",
	size: 42048,
	type: "image/png",
	url: "https://picsum.photos/1000/800?grayscale&random=10"
}, {
	id: "default-4",
	name: "image-2.png",
	size: 62807,
	type: "image/png",
	url: "https://picsum.photos/1000/800?grayscale&random=11"
}];

const getFileIcon = (file) => {
	const type = file.type;

	if(type.startsWith("image/")) {
		return lucideIcon("image", LucideImage, { class: "size-4" });
	}

	if(type.startsWith("video/")) {
		return lucideIcon("video", LucideVideo, { class: "size-4" });
	}

	if(type.startsWith("audio/")) {
		return lucideIcon("headphones", LucideHeadphones, { class: "size-4" });
	}

	if(type.includes("pdf") || type.includes("word") || type.includes("doc")) {
		return lucideIcon("file-text", LucideFileText, { class: "size-4" });
	}

	if(type.includes("excel") || type.includes("sheet")) {
		return lucideIcon("file-spreadsheet", LucideFileSpreadsheet, { class: "size-4" });
	}

	if(type.includes("zip") || type.includes("rar")) {
		return lucideIcon("file-archive", LucideFileArchive, { class: "size-4" });
	}

	return lucideIcon("file-text", LucideFileText, { class: "size-4" });
};

// One simulated upload tick: 5-20% more, 10% chance of failing past 50%.
const advance = (file) => {
	if(file.status !== "uploading") {
		return file;
	}

	const progress = Math.min(file.progress + Math.random() * 15 + 5, 100);

	if(progress > 50 && Math.random() < 0.1) {
		return Object.assign({}, file, { status: "error", error: "Upload failed. Please try again." });
	}

	if(progress >= 100) {
		return Object.assign({}, file, { progress: 100, status: "completed" });
	}

	return Object.assign({}, file, { progress });
};

export default function Pattern({
	maxFiles = 5,
	maxSize = 10 * 1024 * 1024, // 10MB
	accept = "*",
	multiple = true,
	className,
	onFilesChange,
	simulateUpload = true
} = {}) {
	const s = state({
		uploadFiles: defaultImages.map((image) => ({
			id: image.id,
			file: { name: image.name, size: image.size, type: image.type },
			preview: image.url,
			progress: 100,
			status: "completed"
		}))
	});
	const upload = createFileUpload({
		maxFiles,
		maxSize,
		accept,
		multiple,
		initialFiles: defaultImages,
		// Keep the status and progress of files already listed; new ones start uploading.
		onFilesChange: (newFiles) => {
			s.uploadFiles = newFiles.map((file) => {
				const existing = s.uploadFiles.find((entry) => entry.id === file.id);

				return existing
					? Object.assign({}, existing, { file: file.file, id: file.id, preview: file.preview })
					: { file: file.file, id: file.id, preview: file.preview, progress: 0, status: "uploading" };
			});

			if(onFilesChange) {
				onFilesChange(newFiles);
			}
		}
	});

	if(simulateUpload) {
		const interval = setInterval(() => {
			s.uploadFiles = s.uploadFiles.map(advance);
		}, 500);

		onDispose(() => clearInterval(interval));
	}

	const retryUpload = (fileId) => {
		s.uploadFiles = s.uploadFiles.map((file) => (file.id === fileId ? Object.assign({}, file, { progress: 0, status: "uploading", error: undefined }) : file));
	};
	const removeUploadFile = (fileId) => {
		s.uploadFiles = s.uploadFiles.filter((file) => file.id !== fileId);
		upload.removeFile(fileId);
	};
	const count = (status) => s.uploadFiles.filter((file) => file.status === status).length;
	const errors = () => upload.state.errors.map((text, index) => ({ index, text }));

	const row = (fileItem) => el("div", {
		class: "border-border bg-card rounded-lg border p-2.5"
	}, el("div", {
		class: "flex items-start gap-2.5"
	}, el("div", {
		class: "shrink-0"
	}, fileItem.preview && fileItem.file.type.startsWith("image/") ? el("img", {
		src: fileItem.preview,
		alt: fileItem.file.name,
		class: "rounded-lg h-12 w-12 border object-cover"
	}) : el("div", {
		class: "border-border text-muted-foreground rounded-lg flex h-12 w-12 items-center justify-center border"
	}, getFileIcon(fileItem.file))), el("div", {
		class: "min-w-0 flex-1"
	}, el("div", {
		class: "mt-0.75 flex items-center justify-between"
	}, el("p", {
		class: "inline-flex flex-col justify-center gap-1 truncate font-medium"
	}, el("span", {
		class: "text-sm"
	}, fileItem.file.name), el("span", {
		class: "text-muted-foreground text-xs"
	}, formatBytes(fileItem.file.size))), el("div", {
		class: "flex items-center gap-2"
	}, Button({
		onclick: () => removeUploadFile(fileItem.id),
		variant: "ghost",
		size: "icon",
		class: "text-muted-foreground size-6 hover:bg-transparent hover:opacity-100"
	}, lucideIcon("x", LucideX, {
		class: "size-4"
	})))), when(() => fileItem.status === "uploading", () => el("div", {
		class: "mt-2"
	}, Progress({
		value: () => fileItem.progress,
		class: "h-1"
	}))), when(() => fileItem.status === "error" && fileItem.error, () => Alert({
		variant: "destructive",
		class: "mt-2 px-2 py-1"
	}, lucideIcon("circle-alert", LucideCircleAlert, {
		class: "size-4"
	}), AlertTitle({
		class: "text-xs"
	}, () => fileItem.error), AlertAction(Button({
		onclick: () => retryUpload(fileItem.id),
		variant: "ghost",
		size: "icon",
		class: "text-muted-foreground size-6 hover:bg-transparent hover:opacity-100"
	}, lucideIcon("refresh-cw", LucideRefreshCw, {
		class: "size-3.5"
	}))))))));

	return el("div", {
		class: cn("w-full max-w-2xl", className)
	}, el("div", Object.assign({
		class: () => cn("rounded-lg relative border border-dashed p-8 text-center transition-colors", upload.state.isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50")
	}, upload.dropzoneProps()), upload.input({
		class: "sr-only"
	}), el("div", {
		class: "flex flex-col items-center gap-4"
	}, el("div", {
		class: () => cn("flex h-16 w-16 items-center justify-center rounded-full", upload.state.isDragging ? "bg-primary/10" : "bg-muted")
	}, lucideIcon("upload", LucideUpload, {
		class: () => cn("h-6", upload.state.isDragging ? "text-primary" : "text-muted-foreground")
	})), el("div", {
		class: "space-y-2"
	}, el("h3", {
		class: "text-lg font-semibold"
	}, "Upload your files"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Drag and drop files here or click to browse"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "Support for multiple file types up to ", formatBytes(maxSize), " each")), Button({
		onclick: upload.openFileDialog
	}, lucideIcon("upload", LucideUpload, {
		class: "h-4 w-4"
	}), "Select files"))), when(() => s.uploadFiles.length > 0, () => el("div", {
		class: "mt-6 flex items-center justify-between"
	}, el("div", {
		class: "flex items-center gap-2"
	}, el("h4", {
		class: "text-sm font-medium"
	}, "Upload Progress"), el("div", {
		class: "flex items-center gap-2"
	}, when(() => count("completed") > 0, () => Badge({
		size: "sm",
		variant: "success-light"
	}, "Completed: ", () => count("completed"))), when(() => count("error") > 0, () => Badge({
		size: "sm",
		variant: "destructive"
	}, "Failed: ", () => count("error"))), when(() => count("uploading") > 0, () => Badge({
		size: "sm",
		variant: "secondary"
	}, "Uploading: ", () => count("uploading"))))), Button({
		onclick: upload.clearFiles,
		variant: "outline",
		size: "sm"
	}, "Clear all"))), when(() => s.uploadFiles.length > 0, () => el("div", {
		class: "mt-4 space-y-3"
	}, list(() => s.uploadFiles, (fileItem) => fileItem.id, row))), when(() => upload.state.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))));
}
