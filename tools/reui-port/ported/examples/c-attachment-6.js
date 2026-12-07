// Ported from ReUI's c-attachment-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, when } from "@nemanjan00/qrp";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle, AttachmentTrigger } from "@nemanjan00/qrp-shadcdn";
import { File, Upload, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const ICON_UPLOAD = () => lucideIcon("upload", Upload, { "aria-hidden": "true" });
const ICON_FILE = () => lucideIcon("file", File, { "aria-hidden": "true" });
const ICON_REMOVE = () => lucideIcon("x", X, { "aria-hidden": "true" });

// ReUI's useFileUpload hook (hooks/use-file-upload.ts), cut down to what this
// example uses: count/size/type limits, duplicate skipping, image previews.
const formatBytes = (bytes, decimals = 2) => {
	if(bytes === 0) {
		return "0 Bytes";
	}

	const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
	const i = Math.floor(Math.log(bytes) / Math.log(1024));

	return Number.parseFloat((bytes / 1024 ** i).toFixed(decimals)) + sizes[i];
};

const accepts = (accept, file) => accept.split(",").map((type) => type.trim()).some((type) => {
	if(type.startsWith(".")) {
		return `.${file.name.split(".").pop()}`.toLowerCase() === type.toLowerCase();
	}

	if(type.endsWith("/*")) {
		return (file.type || "").startsWith(`${type.split("/")[0]}/`);
	}

	return file.type === type;
});

const fileUpload = ({ maxFiles, maxSize, accept }) => {
	const s = state({ files: [], errors: [] });
	let input = null;

	const addFiles = (incoming) => {
		const fresh = Array.from(incoming).filter((file) => !s.files.some((entry) => entry.file.name === file.name && entry.file.size === file.size));

		if(s.files.length + fresh.length > maxFiles) {
			s.errors = [`You can only upload a maximum of ${maxFiles} files.`];
			return;
		}

		const errors = fresh.flatMap((file) => {
			if(file.size > maxSize) {
				return [`Some files exceed the maximum size of ${formatBytes(maxSize)}.`];
			}

			return accepts(accept, file) ? [] : [`File "${file.name}" is not an accepted file type.`];
		});
		const valid = fresh
			.filter((file) => file.size <= maxSize && accepts(accept, file))
			.map((file) => ({
				file,
				id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
				preview: URL.createObjectURL(file)
			}));

		s.files = [...s.files, ...valid];
		s.errors = errors;

		if(input) {
			input.value = "";
		}
	};

	const removeFile = (id) => {
		const entry = s.files.find((item) => item.id === id);

		if(entry && entry.preview) {
			URL.revokeObjectURL(entry.preview);
		}

		s.files = s.files.filter((item) => item.id !== id);
		s.errors = [];
	};

	const inputProps = () => ({
		type: "file",
		accept,
		multiple: true,
		onchange: (event) => {
			input = event.target;

			if(event.target.files && event.target.files.length > 0) {
				addFiles(event.target.files);
			}
		}
	});

	const openFileDialog = (event) => {
		const root = event.currentTarget.closest("[data-slot=attachment]");

		input = root ? root.querySelector("input[type=file]") : input;

		if(input) {
			input.click();
		}
	};

	return { state: s, removeFile, openFileDialog, inputProps };
};

export default function Pattern() {
	// The helper enforces the count and size limits and is what fills the errors
	// array below. Nothing here uploads: no endpoint, no submit button, so the
	// example cannot pretend to send what it has collected.
	const upload = fileUpload({
		maxFiles: 5,
		maxSize: 10 * 1024 * 1024,
		accept: "image/*,.pdf,.csv"
	});
	const s = upload.state;

	const row = (entry) => Attachment({ state: "idle", size: "sm", class: "w-full" },
		entry.file.type.startsWith("image/") && entry.preview
			? AttachmentMedia({ variant: "image" }, el("img", {
				src: entry.preview,
				alt: "",
				width: 64,
				height: 64,
				loading: "lazy",
				decoding: "async"
			}))
			: AttachmentMedia(ICON_FILE()),
		AttachmentContent(
			AttachmentTitle(entry.file.name),
			AttachmentDescription(formatBytes(entry.file.size))),
		AttachmentActions(AttachmentAction({
			type: "button",
			"aria-label": `Remove ${entry.file.name}`,
			onclick: () => upload.removeFile(entry.id)
		}, ICON_REMOVE())));

	return el("div", { class: "mx-auto flex w-full max-w-sm flex-col gap-2" },
		Attachment({ state: "idle", class: "w-full" },
			AttachmentMedia(ICON_UPLOAD()),
			AttachmentContent(
				AttachmentTitle("Choose files"),
				AttachmentDescription("Images, PDF or CSV, up to 10 MB each")),
			AttachmentTrigger({
				type: "button",
				"aria-haspopup": "dialog",
				"aria-label": "Choose files to attach",
				onclick: upload.openFileDialog
			}),
			el("input", Object.assign(upload.inputProps(), {
				class: "sr-only",
				tabindex: -1,
				"aria-label": "Choose files to attach"
			}))),
		when(() => s.errors.length > 0, () => el("p", { class: "text-destructive text-xs", role: "alert" }, () => s.errors[0])),
		when(() => s.files.length > 0,
			() => el("div", { class: "flex flex-col gap-1.5" }, list(() => s.files, (entry) => entry.id, row)),
			() => el("p", { class: "text-muted-foreground text-xs", "aria-live": "polite" }, "No files chosen yet.")));
}
