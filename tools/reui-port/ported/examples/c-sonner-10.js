// Ported from ReUI's c-sonner-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, onDispose, state } from "@nemanjan00/qrp";
import { Button, Progress, toast } from "@nemanjan00/qrp-shadcdn";
import { File as LucideFile } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/**
 * @param {object} props
 * @param {Function} props.progress thunk: the upload's percent
 */
function UploadToast({
	progress
}) {
	const done = () => progress() >= 100;
	return el("div", {
		class: "bg-popover text-popover-foreground border-border rounded-md flex w-[350px] flex-col gap-3 border p-4 shadow-lg"
	}, el("div", {
		class: "flex items-center gap-3"
	}, el("div", {
		class: "bg-muted flex size-8 shrink-0 items-center justify-center"
	}, lucideIcon("file", LucideFile, {
		class: "size-4",
		"aria-hidden": "true"
	})), el("div", {
		class: "flex flex-1 flex-col"
	}, el("p", {
		class: "text-sm font-medium"
	}, "report-q4-2025.pdf"), el("p", {
		class: "text-muted-foreground text-xs"
	}, "2.4 MB · ", () => done() ? "Complete" : `Uploading... ${progress()}%`))), Progress({
		value: progress,
		class: "**:data-[slot=progress-indicator]:bg-success h-1.5"
	}));
}
export default function Pattern() {
	let timer = null;
	const stop = () => {
		clearInterval(timer);
		timer = null;
	};
	onDispose(stop);
	const showUploadToast = () => {
		// One reactive toast: the interval moves its progress, and only the
		// final update (a 3s auto-dismiss) goes back through toast.custom.
		const upload = state({
			progress: 0
		});
		const render = () => UploadToast({
			progress: () => upload.progress
		});
		const id = toast.custom(render, {
			duration: Infinity
		});
		stop();
		timer = setInterval(() => {
			upload.progress = Math.min(upload.progress + Math.floor(Math.random() * 15) + 5, 100);
			if (upload.progress >= 100) {
				stop();
				toast.custom(render, {
					id,
					duration: 3000
				});
			}
		}, 500);
	};
	return el("div", {
		class: "flex items-center justify-center"
	}, Button({
		onclick: showUploadToast,
		variant: "outline",
		class: "w-fit"
	}, "Upload Toast"));
}
