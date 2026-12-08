/**
 * @block solution-files-02
 * @title Upload queue
 * @description A drop zone that accepts files (or a picker) and lists them in an upload queue with per-file progress, type labels, cancel and retry.
 * @categories solution-files, files, upload
 */
import { el, state, list, onDispose } from "@nemanjan00/qrp";
import { Button, Progress } from "@nemanjan00/qrp-shadcdn";
import { CloudUpload, X, RotateCcw } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ CloudUpload, X, RotateCcw });
const TICK_MS = 200;

export default function SolutionFiles02() {
	const s = state({ next: 3, dragging: false, files: [
		{ id: 1, name: "site-photos.zip", size: "48 MB", progress: 64, failed: false },
		{ id: 2, name: "invoice-0193.pdf", size: "210 KB", progress: 30, failed: true }
	] });
	const timer = setInterval(() => {
		s.files = s.files.map((file) => (file.failed || file.progress >= 100 ? file : { ...file, progress: Math.min(100, file.progress + 7) }));
	}, TICK_MS);
	onDispose(() => clearInterval(timer));
	const add = (names) => {
		s.files = s.files.concat(names.map((name, index) => ({ id: s.next + index, name, size: "—", progress: 0, failed: false })));
		s.next += names.length;
	};
	return el("section", { class: "mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-8" },
		el("label", {
			class: () => `flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-8 text-center transition-colors ${s.dragging ? "border-primary bg-primary/5" : "hover:bg-muted/40"}`,
			ondragover: (event) => {
				event.preventDefault();
				s.dragging = true;
			},
			ondragleave: () => {
				s.dragging = false;
			},
			ondrop: (event) => {
				event.preventDefault();
				s.dragging = false;
				add(Array.from(event.dataTransfer.files).map((file) => file.name));
			}
		},
		I.CloudUpload({ class: "size-8 text-muted-foreground" }),
		el("span", { class: "text-sm font-medium" }, "Drop files here or click to browse"),
		el("span", { class: "text-xs text-muted-foreground" }, "Any type, up to 2 GB each"),
		el("input", { type: "file", multiple: true, class: "sr-only", onchange: (event) => add(Array.from(event.target.files).map((file) => file.name)) })),
		el("ul", { class: "flex flex-col gap-3" }, list(() => s.files, (file) => file.id, (file) => {
			const current = () => s.files.find((entry) => entry.id === file.id) || file;
			return el("li", { class: "flex flex-col gap-1.5 rounded-lg border p-3" },
				el("div", { class: "flex items-center gap-2 text-sm" },
					el("span", { class: "flex-1 truncate font-medium" }, file.name),
					el("span", { class: "text-xs text-muted-foreground tabular-nums" }, () => {
						if (current().failed) {
							return "Failed";
						}
						return current().progress >= 100 ? "Done" : `${current().progress}%`;
					}),
					() => (current().failed ? Button({ variant: "ghost", size: "icon-xs", "aria-label": `Retry ${file.name}`, onclick: () => {
						s.files = s.files.map((entry) => (entry.id === file.id ? { ...entry, failed: false } : entry));
					} }, I.RotateCcw()) : null),
					Button({ variant: "ghost", size: "icon-xs", "aria-label": `Remove ${file.name}`, onclick: () => {
						s.files = s.files.filter((entry) => entry.id !== file.id);
					} }, I.X())),
				Progress({ value: () => current().progress, class: () => (current().failed ? "[&>*]:bg-destructive" : ""), "aria-label": `${file.name} progress` }));
		})));
}
