// Ported from ReUI's c-file-type-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { FileType, getFileType } from "@nemanjan00/qrp-shadcdn/reui/file-type";
/* Newest first. 3 revisions are the same DOCX, so the label carries the
   version instead of repeating the extension. A longer label (SIGNED,
   CA-1042) keeps the same band and sets its text smaller to fit. */
const REVISIONS = [{
	file: "agreement-signed.pdf",
	label: "SIGNED",
	note: "Countersigned",
	date: "2026-10-04",
	dateLabel: "Oct 4"
}, {
	file: "agreement-v3.docx",
	label: "V3",
	note: "Counsel review",
	date: "2026-09-28",
	dateLabel: "Sep 28"
}, {
	file: "agreement-v2.docx",
	label: "V2",
	note: "Pricing schedule added",
	date: "2026-09-19",
	dateLabel: "Sep 19"
}, {
	file: "agreement-v1.docx",
	label: "V1",
	note: "First draft",
	date: "2026-09-12",
	dateLabel: "Sep 12"
}];
function Dot() {
	return el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
	});
}
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-md flex-col gap-4"
	}, el("div", {
		class: "flex items-center gap-3"
	}, FileType({
		type: "empty",
		variant: "light",
		size: "xl",
		label: "CA-1042"
	}), el("div", {
		class: "flex min-w-0 flex-col gap-0.5"
	}, el("p", {
		class: "truncate text-sm font-medium"
	}, "Supply agreement"), el("p", {
		class: "text-muted-foreground truncate text-sm"
	}, "Northwind Foods", Dot(), REVISIONS.length, " revisions"))), ItemGroup({
		"aria-label": "Revisions"
	}, REVISIONS.map(revision => Item({
		role: "listitem",
		variant: "outline",
		size: "sm"
	}, ItemMedia(FileType({
		type: getFileType(revision.file),
		variant: "light",
		label: revision.label,
		"aria-hidden": "true"
	})), ItemContent({
		class: "min-w-0"
	}, ItemTitle({
		class: "max-w-full"
	}, el("span", {
		class: "truncate"
	}, revision.file)), ItemDescription(revision.note, Dot(), el("time", {
		dateTime: revision.date
	}, revision.dateLabel)))))));
}
