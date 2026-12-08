// Ported from ReUI's c-file-upload-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, when } from "@nemanjan00/qrp";
import { Button, createFileUpload } from "@nemanjan00/qrp-shadcdn";
import { CircleUserRound } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

export default function Pattern() {
	const upload = createFileUpload({
		accept: "image/*"
	});
	const first = () => upload.state.files[0];
	const previewUrl = () => (first() && first().preview) || null;
	const fileName = () => (first() && first().file.name) || null;

	return el("div", {
		class: "flex flex-col items-center gap-2"
	}, el("div", {
		class: "inline-flex items-center gap-2 align-top"
	}, el("div", {
		class: "border-input rounded-md relative flex size-9 shrink-0 items-center justify-center overflow-hidden border",
		"aria-label": () => (previewUrl() ? "Preview of uploaded image" : "Default user avatar")
	}, when(previewUrl, (url) => el("img", {
		class: "size-full object-cover",
		src: url,
		alt: "Preview of uploaded image",
		width: 32,
		height: 32
	}), () => lucideIcon("circle-user-round", CircleUserRound, {
		class: "opacity-60",
		width: 16,
		height: 16,
		"aria-hidden": "true"
	}))), el("div", {
		class: "relative inline-block"
	}, Button({
		onclick: upload.openFileDialog,
		"aria-haspopup": "dialog"
	}, () => (fileName() ? "Change image" : "Upload image")), upload.input({
		class: "sr-only",
		"aria-label": "Upload image file",
		tabindex: -1
	}))), when(fileName, (name) => el("div", {
		class: "inline-flex gap-2 text-xs"
	}, el("p", {
		class: "text-muted-foreground truncate",
		"aria-live": "polite"
	}, name), " ", el("button", {
		onclick: () => upload.removeFile(first().id),
		class: "text-destructive cursor-pointer font-medium hover:underline",
		"aria-label": `Remove ${name}`
	}, "Remove")), () => el("div", {
		class: "inline-flex gap-2 text-xs"
	}, el("p", {
		class: "text-muted-foreground truncate",
		"aria-live": "polite"
	}, "No image attached"))));
}
