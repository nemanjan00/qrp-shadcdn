// Ported from ReUI's c-file-type-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Button, Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { FileType, getFileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
import { Download } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const ATTACHMENTS = [{
	id: "agreement",
	name: "master-services-agreement-signed.pdf",
	size: "2.1 MB",
	modified: "2026-10-06",
	modifiedLabel: "Oct 6"
}, {
	id: "deck",
	name: "q3-board-deck.pptx",
	size: "18.4 MB",
	modified: "2026-10-02",
	modifiedLabel: "Oct 2"
}, {
	id: "forecast",
	name: "revenue-forecast-2027.xlsx",
	size: "860 KB",
	modified: "2026-09-29",
	modifiedLabel: "Sep 29"
}, {
	id: "brief",
	name: "launch-brief.docx",
	size: "312 KB",
	modified: "2026-09-24",
	modifiedLabel: "Sep 24"
}, {
	id: "demo",
	name: "product-demo.mp4",
	size: "64.2 MB",
	modified: "2026-09-18",
	modifiedLabel: "Sep 18"
}];
export default function Pattern() {
	return ItemGroup({
		"aria-label": "Attachments",
		class: "mx-auto w-full max-w-md"
	}, ATTACHMENTS.map(file => // ItemGroup is a role="list", so each row declares itself a listitem
	// or assistive tech announces an empty list.
		Item({
			role: "listitem",
			variant: "outline",
			size: "sm"
		}, ItemMedia(FileType({
			type: getFileType(file.name),
			variant: "light",
			"aria-hidden": "true"
		})), ItemContent({
			class: "min-w-0"
		}, ItemTitle({
			class: "max-w-full"
		}, el("span", {
			class: "truncate",
			title: file.name
		}, file.name)), ItemDescription(file.size, el("span", {
			"aria-hidden": "true",
			class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
		}), el("time", {
			dateTime: file.modified
		}, file.modifiedLabel))), ItemActions(Button({
			type: "button",
			variant: "ghost",
			size: "icon-sm",
			"aria-label": `Download ${file.name}`
		}, lucideIcon("download", Download, {
			"aria-hidden": "true"
		}))))));
}
