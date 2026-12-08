/**
 * @block solution-files-01
 * @title File manager
 * @description A file browser: breadcrumb path, grid/list view toggle, file-type icons, multi-select, storage usage bar and an upload button.
 * @categories solution-files, files, app
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button, Progress, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";
import { Folder, FileText, FileImage, FileSpreadsheet, LayoutGrid, List, Upload } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Folder, FileText, FileImage, FileSpreadsheet, LayoutGrid, List, Upload });
const FILES = [
	{ id: "f1", name: "Brand assets", kind: "folder", size: "—", modified: "Jan 12" },
	{ id: "f2", name: "Q4 report.pdf", kind: "doc", size: "2.4 MB", modified: "Jan 10" },
	{ id: "f3", name: "Hero shot.png", kind: "image", size: "5.1 MB", modified: "Jan 8" },
	{ id: "f4", name: "Budget 2026.xlsx", kind: "sheet", size: "380 KB", modified: "Jan 3" },
	{ id: "f5", name: "Contracts", kind: "folder", size: "—", modified: "Dec 19" }
];
const ICON = { folder: I.Folder, doc: I.FileText, image: I.FileImage, sheet: I.FileSpreadsheet };

export default function SolutionFiles01() {
	const s = state({ view: "grid", selected: [] });
	const toggle = (id) => {
		s.selected = s.selected.includes(id) ? s.selected.filter((value) => value !== id) : s.selected.concat([id]);
	};
	const tile = (file) => el("button", {
		type: "button",
		"aria-pressed": () => String(s.selected.includes(file.id)),
		class: () => `flex flex-col items-center gap-2 rounded-lg border p-4 text-center text-sm hover:bg-muted/50 ${s.selected.includes(file.id) ? "border-primary bg-primary/5" : ""}`,
		onclick: () => toggle(file.id)
	}, ICON[file.kind]({ class: "size-8 text-muted-foreground" }), el("span", { class: "w-full truncate" }, file.name));
	const row = (file) => el("button", {
		type: "button",
		"aria-pressed": () => String(s.selected.includes(file.id)),
		class: () => `grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 px-3 py-2 text-left text-sm hover:bg-muted/50 sm:grid-cols-[auto_1fr_90px_80px] ${s.selected.includes(file.id) ? "bg-primary/5" : ""}`,
		onclick: () => toggle(file.id)
	}, ICON[file.kind]({ class: "size-4 text-muted-foreground" }), el("span", { class: "truncate" }, file.name), el("span", { class: "hidden text-muted-foreground sm:block" }, file.size), el("span", { class: "text-muted-foreground" }, file.modified));
	return el("section", { class: "mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex flex-wrap items-center justify-between gap-3" },
			Breadcrumb(BreadcrumbList(BreadcrumbItem(BreadcrumbLink({ href: "#" }, "Drive")), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbPage("Marketing")))),
			el("div", { class: "flex items-center gap-2" },
				ToggleGroup({ type: "single", variant: "outline", size: "sm", value: [s, "view"] },
					ToggleGroupItem({ value: "grid", "aria-label": "Grid view" }, I.LayoutGrid()),
					ToggleGroupItem({ value: "list", "aria-label": "List view" }, I.List())),
				Button({ size: "sm" }, I.Upload(), "Upload"))),
		el("p", { class: "min-h-5 text-sm text-muted-foreground", "aria-live": "polite" }, () => (s.selected.length ? `${s.selected.length} selected` : "")),
		when(() => s.view, (view) => (view === "grid"
			? el("div", { class: "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5" }, FILES.map(tile))
			: el("div", { class: "flex flex-col divide-y rounded-lg border" }, FILES.map(row)))),
		el("div", { class: "flex flex-col gap-2 rounded-lg border p-4" },
			el("div", { class: "flex justify-between text-sm" }, el("span", {}, "Storage"), el("span", { class: "text-muted-foreground tabular-nums" }, "68.2 GB of 100 GB")),
			Progress({ value: 68, "aria-label": "Storage used" })));
}
