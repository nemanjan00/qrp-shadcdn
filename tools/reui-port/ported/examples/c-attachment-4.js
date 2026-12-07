// Ported from ReUI's c-attachment-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Attachment, AttachmentContent, AttachmentDescription, AttachmentGroup, AttachmentMedia, AttachmentTitle } from "@nemanjan00/qrp-shadcdn";
import { Code, FileJson, FileSpreadsheet, FileText } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const ICON_REPORT = () => lucideIcon("file-text", FileText, {
	"aria-hidden": "true"
});
const ICON_SHEET = () => lucideIcon("file-spreadsheet", FileSpreadsheet, {
	"aria-hidden": "true"
});
const ICON_JSON = () => lucideIcon("file-json", FileJson, {
	"aria-hidden": "true"
});
const ICON_CODE = () => lucideIcon("code", Code, {
	"aria-hidden": "true"
});
export default function Pattern() {
	// Size is hierarchy here, not decoration: default is the one thing the
	// reader is meant to open, sm is the working set behind it, and xs is the
	// evidence the answer cites. Three rungs, three jobs, no controls.
	return el("div", {
		class: "mx-auto flex w-full max-w-sm flex-col gap-4"
	}, el("div", {
		class: "flex flex-col gap-2"
	}, el("p", {
		class: "text-muted-foreground text-xs font-medium"
	}, "Deliverable"), Attachment({
		class: "w-full"
	}, AttachmentMedia(ICON_REPORT()), AttachmentContent(AttachmentTitle("billing-incident-report.pdf"), AttachmentDescription("PDF", el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
	}), "2.3 MB")))), el("div", {
		class: "flex flex-col gap-2"
	}, el("p", {
		class: "text-muted-foreground text-xs font-medium"
	}, "Working files"), Attachment({
		size: "sm",
		class: "w-full"
	}, AttachmentMedia(ICON_SHEET()), AttachmentContent(AttachmentTitle("refund-queue.csv"), AttachmentDescription("CSV", el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
	}), "96 KB"))), Attachment({
		size: "sm",
		class: "w-full"
	}, AttachmentMedia(ICON_JSON()), AttachmentContent(AttachmentTitle("webhook-replays.json"), AttachmentDescription("JSON", el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
	}), "41 KB")))), el("div", {
		class: "flex flex-col gap-2"
	}, el("p", {
		class: "text-muted-foreground text-xs font-medium"
	}, "Cited snippets"), AttachmentGroup({
		tabindex: 0,
		role: "group",
		"aria-label": "Cited snippets"
	}, Attachment({
		size: "xs"
	}, AttachmentMedia(ICON_CODE()), AttachmentContent(AttachmentTitle("dunning.ts"))), Attachment({
		size: "xs"
	}, AttachmentMedia(ICON_CODE()), AttachmentContent(AttachmentTitle("webhook-router.ts"))), Attachment({
		size: "xs"
	}, AttachmentMedia(ICON_REPORT()), AttachmentContent(AttachmentTitle("retry-policy.md"))))));
}
