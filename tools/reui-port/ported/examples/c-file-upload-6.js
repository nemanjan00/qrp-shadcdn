// Ported from ReUI's c-file-upload-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, cn, createFileUpload, formatBytes, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CircleAlert as LucideCircleAlert, CloudUpload as LucideCloudUpload, Download as LucideDownload, FileArchive as LucideFileArchive, FileSpreadsheet as LucideFileSpreadsheet, FileText as LucideFileText, Headphones as LucideHeadphones, Image as LucideImage, RefreshCw as LucideRefreshCw, Trash2 as LucideTrash2, Upload as LucideUpload, Video as LucideVideo } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// Default files, as already uploaded ones.
const defaultFiles = [{
	id: "default-doc-1",
	name: "document.pdf",
	size: 529254,
	type: "application/pdf",
	url: "/media/files/document.pdf"
}, {
	id: "default-doc-2",
	name: "intro.zip",
	size: 252846,
	type: "application/zip",
	url: "/media/files/intro.zip"
}, {
	id: "default-doc-3",
	name: "conclusion.xlsx",
	size: 353126,
	type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
	url: "/media/files/conclusion.xlsx"
}, {
	id: "default-doc-4",
	name: "package.json",
	size: 697,
	type: "application/json",
	url: "/media/files/package.json"
}];

const RING = 2 * Math.PI * 14;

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

const LABELS = [
	[(type) => type.startsWith("image/"), "Image"],
	[(type) => type.startsWith("video/"), "Video"],
	[(type) => type.startsWith("audio/"), "Audio"],
	[(type) => type.includes("pdf"), "PDF"],
	[(type) => type.includes("word") || type.includes("doc"), "Word"],
	[(type) => type.includes("excel") || type.includes("sheet"), "Excel"],
	[(type) => type.includes("zip") || type.includes("rar"), "Archive"],
	[(type) => type.includes("json"), "JSON"],
	[(type) => type.includes("text"), "Text"]
];

const getFileTypeLabel = (file) => {
	const match = LABELS.find(([test]) => test(file.type));

	return match ? match[1] : "File";
};

// One simulated upload tick: 5-20% more; on reaching 100% it fails 10% of the time.
const advance = (file) => {
	if(file.status !== "uploading") {
		return file;
	}

	const progress = Math.min(file.progress + Math.random() * 15 + 5, 100);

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
			file: { name: file.name, size: file.size, type: file.type },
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

	const removeUploadFile = (fileId) => {
		s.uploadFiles = s.uploadFiles.filter((file) => file.id !== fileId);
		upload.removeFile(fileId);
	};
	const retryUpload = (fileId) => {
		s.uploadFiles = s.uploadFiles.map((file) => (file.id === fileId ? Object.assign({}, file, { progress: 0, status: "uploading", error: undefined }) : file));
	};
	const errors = () => upload.state.errors.map((text, index) => ({ index, text }));

	const progressRing = (fileItem) => el("div", {
		class: "relative"
	}, el("svg", {
		class: "size-8 -rotate-90",
		viewBox: "0 0 32 32"
	}, el("circle", {
		cx: "16",
		cy: "16",
		r: "14",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "2",
		class: "text-muted-foreground/20"
	}), el("circle", {
		cx: "16",
		cy: "16",
		r: "14",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "2",
		"stroke-dasharray": `${RING}`,
		"stroke-dashoffset": () => `${RING * (1 - fileItem.progress / 100)}`,
		class: "text-primary transition-all duration-300",
		"stroke-linecap": "round"
	})), el("div", {
		class: "absolute inset-0 flex items-center justify-center"
	}, getFileIcon(fileItem.file)));

	const row = (fileItem) => TableRow(TableCell({
		class: "py-2 ps-1.5"
	}, el("div", {
		class: "flex items-center gap-1"
	}, el("div", {
		class: cn("text-muted-foreground/80 relative flex size-8 shrink-0 items-center justify-center")
	}, when(() => fileItem.status === "uploading", () => progressRing(fileItem), () => el("div", {
		class: "flex size-8 items-center justify-center"
	}, getFileIcon(fileItem.file)))), el("p", {
		class: "flex items-center gap-1 truncate text-sm font-medium"
	}, fileItem.file.name, when(() => fileItem.status === "error", () => Badge({
		variant: "destructive-light",
		size: "sm"
	}, "Error"))))), TableCell({
		class: "py-2"
	}, Badge({
		variant: "secondary",
		class: "text-xs"
	}, getFileTypeLabel(fileItem.file))), TableCell({
		class: "text-muted-foreground py-2 text-sm"
	}, formatBytes(fileItem.file.size)), TableCell({
		class: "py-2"
	}, el("div", {
		class: "flex items-center gap-1"
	}, fileItem.preview ? Button({
		size: "icon",
		variant: "ghost",
		class: "size-8"
	}, lucideIcon("download", LucideDownload, {
		class: "size-3.5"
	})) : null, when(() => fileItem.status === "error", () => Button({
		onclick: () => retryUpload(fileItem.id),
		variant: "ghost",
		size: "icon",
		class: "text-destructive/80 hover:text-destructive size-8"
	}, lucideIcon("refresh-cw", LucideRefreshCw, {
		class: "size-3.5"
	})), () => Button({
		onclick: () => removeUploadFile(fileItem.id),
		variant: "ghost",
		size: "icon",
		class: "size-8"
	}, lucideIcon("trash-2", LucideTrash2, {
		class: "size-3.5"
	}))))));

	return el("div", {
		class: cn("w-full space-y-4", className)
	}, el("div", Object.assign({
		class: () => cn("relative rounded-lg border border-dashed p-6 text-center transition-colors", upload.state.isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50")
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
	}, lucideIcon("cloud-upload", LucideCloudUpload, {
		class: "h-4 w-4"
	}), "Add files"), Button({
		onclick: upload.clearFiles,
		variant: "outline",
		size: "sm"
	}, lucideIcon("trash-2", LucideTrash2, {
		class: "h-4 w-4"
	}), "Remove all"))), el("div", {
		class: "rounded-lg border"
	}, Table(TableHeader(TableRow({
		class: "text-xs"
	}, TableHead({
		class: "h-9 ps-4"
	}, "Name"), TableHead({
		class: "h-9"
	}, "Type"), TableHead({
		class: "h-9"
	}, "Size"), TableHead({
		class: "h-9 w-[100px] ps-4"
	}, "Actions"))), TableBody(list(() => s.uploadFiles, (fileItem) => fileItem.id, row)))))), when(() => upload.state.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))));
}
