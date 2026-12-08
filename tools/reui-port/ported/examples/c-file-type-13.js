// Ported from ReUI's c-file-type-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// A factory per icon: each file draws it twice (outline and solid).
import { el } from "@nemanjan00/qrp";
import { FileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
import { CloudUpload, EyeOff, Link, Lock, ShieldCheck, Star } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const FILES = [{
	type: "pdf",
	caption: "Locked PDF",
	icon: () => lucideIcon("lock", Lock, {})
}, {
	type: "docx",
	caption: "Verified DOCX",
	icon: () => lucideIcon("shield-check", ShieldCheck, {})
}, {
	type: "xlsx",
	caption: "Shared XLSX",
	icon: () => lucideIcon("link", Link, {})
}, {
	type: "png",
	caption: "Starred PNG",
	icon: () => lucideIcon("star", Star, {})
}, {
	type: "fig",
	caption: "Hidden FIG",
	icon: () => lucideIcon("eye-off", EyeOff, {})
}, {
	type: "zip",
	caption: "Uploading ZIP",
	icon: () => lucideIcon("cloud-upload", CloudUpload, {})
}];
export default function Pattern() {
	return el("ul", {
		class: "mx-auto grid w-fit grid-cols-3 gap-x-8 gap-y-6"
	}, FILES.map(file => el("li", {
		class: "flex flex-col items-center gap-2.5"
	}, el("div", {
		class: "flex gap-2"
	}, FileType({
		type: file.type,
		icon: file.icon,
		"aria-hidden": "true"
	}), FileType({
		type: file.type,
		icon: file.icon,
		variant: "solid",
		"aria-hidden": "true"
	})), el("span", {
		class: "text-muted-foreground text-xs"
	}, file.caption))));
}
