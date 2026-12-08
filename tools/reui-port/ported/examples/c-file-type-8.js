// Ported from ReUI's c-file-type-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state, when } from "@nemanjan00/qrp";
import { Button, Item, ItemActions, ItemContent, ItemGroup, ItemMedia, ItemTitle, Progress } from "@nemanjan00/qrp-shadcdn";
import { FileType, getFileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
import { RotateCw, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/**
 * The same name, type and size a browser File carries, plus the upload
 * state. `type` is the MIME type, which a Blob or a pasted image has even
 * when its name says nothing useful.
 */

const QUEUE = [{
	id: "contract",
	name: "vendor-contract-2027.pdf",
	type: "application/pdf",
	size: 2_140_000,
	progress: 100,
	status: "done"
}, {
	id: "forecast",
	name: "q4-forecast.xlsx",
	type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
	size: 1_460_000,
	progress: 72,
	status: "uploading"
}, {
	id: "walkthrough",
	name: "onboarding-walkthrough.mov",
	type: "video/quicktime",
	size: 48_600_000,
	progress: 18,
	status: "uploading"
}, {
	id: "assets",
	name: "brand-assets.zip",
	type: "application/zip",
	size: 12_400_000,
	progress: 38,
	status: "failed"
}];

// Decimal units (1 MB is 1,000,000 bytes), as macOS Finder shows them, so a
// size here matches the one the user saw when picking the file.
function formatSize(bytes) {
	return bytes < 1_000_000 ? `${Math.round(bytes / 1_000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}
export default function Pattern() {
	// Copied, so the demo never writes into the module-level QUEUE.
	const s = state({
		files: QUEUE.map(file => ({ ...file }))
	});
	// Counted on read, so the summary can never disagree with the rows.
	const done = () => s.files.filter(file => file.status === "done").length;
	const failed = () => s.files.filter(file => file.status === "failed").length;

	// Focus lands here when the clicked button unmounts.
	const status = el("p", {
		role: "status",
		tabindex: -1,
		class: "text-muted-foreground text-xs outline-none"
	}, () => s.files.length === 0 ? "No files in the queue." : `${done()} of ${s.files.length} uploaded${failed() ? `, ${failed()} failed` : ""}`);

	// The button that was clicked unmounts with its row (or its retry slot),
	// so focus moves to the summary first and the new count is read out.
	const remove = id => {
		status.focus();
		s.files = s.files.filter(file => file.id !== id);
	};

	// A real retry restarts the transfer. The demo resolves it at once rather
	// than faking progress with a timer.
	const retry = id => {
		status.focus();
		s.files = s.files.map(file => file.id === id ? {
			...file,
			progress: 100,
			status: "done"
		} : file);
	};

	// One row per file, kept across changes; only its status-dependent parts
	// swap when the file is retried.
	const Row = file => Item({
		role: "listitem",
		variant: "outline",
		size: "sm"
	}, ItemMedia(FileType({
		type: () => getFileType(file.type),
		size: "sm",
		"aria-hidden": "true"
	})), ItemContent({
		class: "min-w-0"
	}, ItemTitle({
		class: "max-w-full"
	}, el("span", {
		class: "truncate",
		title: () => file.name
	}, () => file.name)), when(() => file.status === "uploading", () => el("div", {
		class: "flex h-4 items-center gap-2"
	}, Progress({
		value: () => file.progress,
		"aria-label": () => `Uploading ${file.name}`,
		class: "flex-1"
	}), el("span", {
		class: "text-muted-foreground w-8 text-right text-xs tabular-nums"
	}, () => file.progress, "%")), () => el("p", {
		class: "text-muted-foreground text-xs leading-4"
	}, () => formatSize(file.size), el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
	}), when(() => file.status === "done", () => "Uploaded", () => el("span", {
		class: "text-destructive"
	}, "Failed at ", () => file.progress, "%"))))), ItemActions(when(() => file.status === "failed", () => Button({
		type: "button",
		variant: "ghost",
		size: "icon-sm",
		"aria-label": () => `Retry upload of ${file.name}`,
		onclick: () => retry(file.id)
	}, lucideIcon("rotate-cw", RotateCw, {
		"aria-hidden": "true"
	}))), Button({
		type: "button",
		variant: "ghost",
		size: "icon-sm",
		"aria-label": () => file.status === "uploading" ? `Cancel upload of ${file.name}` : `Remove ${file.name}`,
		onclick: () => remove(file.id)
	}, lucideIcon("x", X, {
		"aria-hidden": "true"
	}))));
	return el("div", {
		class: "mx-auto flex w-full max-w-md flex-col gap-3"
	}, status, when(() => s.files.length > 0, () => ItemGroup({
		"aria-label": "Upload queue"
	}, list(() => s.files, file => file.id, Row))));
}
