// Ported from ReUI's c-file-upload-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, when } from "@nemanjan00/qrp";
import { Button, cn, createFileUpload, formatBytes } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { CircleAlert as LucideCircleAlert, File as LucideFile, Plus as LucidePlus, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const isImage = (file) => file.type.startsWith("image/");

export default function Pattern({
	maxFiles = 3,
	maxSize = 2 * 1024 * 1024, // 2MB
	accept = "image/*",
	multiple = true,
	className,
	onFilesChange
} = {}) {
	const upload = createFileUpload({
		maxFiles,
		maxSize,
		accept,
		multiple,
		onFilesChange
	});
	const files = () => upload.state.files;
	const errors = () => upload.state.errors.map((text, index) => ({ index, text }));
	const title = (fileItem) => `${fileItem.file.name} (${formatBytes(fileItem.file.size)})`;

	return el("div", {
		class: cn("w-full max-w-lg", className)
	}, el("div", Object.assign({
		class: () => cn("border-border rounded-lg flex items-center gap-3 border border-dashed p-4 transition-colors", upload.state.isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/50")
	}, upload.dropzoneProps()), upload.input({
		class: "sr-only"
	}), Button({
		onclick: upload.openFileDialog,
		size: "sm",
		class: () => cn(upload.state.isDragging && "animate-bounce")
	}, lucideIcon("plus", LucidePlus, {
		class: "h-4 w-4"
	}), "Add files"), el("div", {
		class: "flex flex-1 items-center gap-2"
	}, when(() => files().length === 0, () => el("p", {
		class: "text-muted-foreground text-sm"
	}, "Drop files here or click to browse (max ", maxFiles, " files)"), () => list(files, (fileItem) => fileItem.id, (fileItem) => el("div", {
		class: "group/item relative shrink-0"
	}, isImage(fileItem.file) && fileItem.preview ? el("img", {
		src: fileItem.preview,
		alt: fileItem.file.name,
		class: "h-12 w-12 rounded-lg border object-cover",
		title: title(fileItem)
	}) : el("div", {
		class: "bg-muted flex h-12 w-12 items-center justify-center rounded-lg border",
		title: title(fileItem)
	}, lucideIcon("file", LucideFile, {
		class: "text-muted-foreground h-5 w-5"
	})), Button({
		onclick: () => upload.removeFile(fileItem.id),
		variant: "outline",
		size: "icon",
		class: "absolute -end-2 -top-2 size-5 rounded-full opacity-0 shadow-md transition-opacity group-hover/item:opacity-100"
	}, lucideIcon("x", LucideX, {
		class: "size-3"
	})))))), when(() => files().length > 0, () => el("div", {
		class: "text-muted-foreground shrink-0 text-xs"
	}, () => files().length, "/", maxFiles))), when(() => upload.state.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))));
}
