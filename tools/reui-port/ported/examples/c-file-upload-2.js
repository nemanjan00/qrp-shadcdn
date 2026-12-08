// Ported from ReUI's c-file-upload-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, when } from "@nemanjan00/qrp";
import { Button, cn, createFileUpload, formatBytes } from "@nemanjan00/qrp-shadcdn";
import { Alert, AlertDescription, AlertTitle } from "@nemanjan00/qrp-shadcdn/reui/alert";
import { CircleAlert as LucideCircleAlert, User as LucideUser, X as LucideX } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

export default function Pattern({
	maxSize = 2 * 1024 * 1024, // 2MB
	className,
	onFileChange,
	defaultAvatar
} = {}) {
	const upload = createFileUpload({
		maxFiles: 1,
		maxSize,
		accept: "image/*",
		multiple: false,
		onFilesChange: (files) => {
			if(onFileChange) {
				onFileChange(files[0] || null);
			}
		}
	});
	const currentFile = () => upload.state.files[0];
	const previewUrl = () => (currentFile() && currentFile().preview) || defaultAvatar;
	// Errors can repeat, so rows are keyed by position.
	const errors = () => upload.state.errors.map((text, index) => ({ index, text }));

	return el("div", {
		class: cn("flex flex-col items-center gap-4", className)
	}, el("div", {
		class: "relative"
	}, el("div", Object.assign({
		class: () => cn("group/avatar relative h-24 w-24 cursor-pointer overflow-hidden rounded-full border border-dashed transition-colors", upload.state.isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-muted-foreground/20", previewUrl() && "border-solid"),
		onclick: upload.openFileDialog
	}, upload.dropzoneProps()), upload.input({
		class: "sr-only"
	}), when(previewUrl, (url) => el("img", {
		src: url,
		alt: "Avatar",
		class: "h-full w-full object-cover"
	}), () => el("div", {
		class: "flex h-full w-full items-center justify-center"
	}, lucideIcon("user", LucideUser, {
		class: "text-muted-foreground size-6"
	})))), when(currentFile, (file) => Button({
		size: "icon",
		variant: "outline",
		onclick: () => upload.removeFile(file.id),
		class: "absolute end-0.5 top-0.5 z-10 size-6 rounded-full dark:bg-zinc-800 hover:dark:bg-zinc-700",
		"aria-label": "Remove avatar"
	}, lucideIcon("x", LucideX, {
		class: "size-3.5"
	})))), el("div", {
		class: "space-y-0.5 text-center"
	}, el("p", {
		class: "text-sm font-medium"
	}, () => (currentFile() ? "Avatar uploaded" : "Upload avatar")), el("p", {
		class: "text-muted-foreground text-xs"
	}, "PNG, JPG up to ", formatBytes(maxSize))), when(() => upload.state.errors.length > 0, () => Alert({
		variant: "destructive",
		class: "mt-5"
	}, lucideIcon("circle-alert", LucideCircleAlert), AlertTitle("File upload error(s)"), AlertDescription(list(errors, (error) => error.index, (error) => el("p", {
		class: "last:mb-0"
	}, () => error.text))))));
}
