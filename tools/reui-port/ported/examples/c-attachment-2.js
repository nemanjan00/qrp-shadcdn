// Ported from ReUI's c-attachment-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, when } from "@nemanjan00/qrp";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentGroup, AttachmentMedia, AttachmentTitle, Field, FieldLabel, InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupTextarea, uid } from "@nemanjan00/qrp-shadcdn";
import { ArrowUp, Code, FileSpreadsheet, FileText, Image, Paperclip, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// Icons are factories: a node can sit in one place only, and two files share
// the sheet and text icons.
const ICON_SHEET = () => lucideIcon("file-spreadsheet", FileSpreadsheet, { "aria-hidden": "true" });
const ICON_IMAGE = () => lucideIcon("image", Image, { "aria-hidden": "true" });
const ICON_TEXT = () => lucideIcon("file-text", FileText, { "aria-hidden": "true" });
const ICON_CODE = () => lucideIcon("code", Code, { "aria-hidden": "true" });
const ICON_REMOVE = () => lucideIcon("x", X, { "aria-hidden": "true" });
const ICON_ATTACH = () => lucideIcon("paperclip", Paperclip, { "aria-hidden": "true" });
const ICON_SEND = () => lucideIcon("arrow-up", ArrowUp, { "aria-hidden": "true" });

const FILES = [
	{ id: "churn", name: "churn-drivers.csv", icon: ICON_SHEET },
	{ id: "pricing", name: "pricing-tiers-v4.xlsx", icon: ICON_SHEET },
	{ id: "latency", name: "checkout-latency.png", icon: ICON_IMAGE },
	{ id: "limits", name: "rate-limits.md", icon: ICON_TEXT },
	{ id: "trace", name: "stack-trace-2041.log", icon: ICON_CODE },
	{ id: "invoice", name: "invoice-3182.pdf", icon: ICON_TEXT }
];

export default function Pattern() {
	const id = uid("composer");
	const s = state({ attachedIds: ["churn", "pricing", "latency"] });

	// Derived on read, like the React version derives them during render.
	const attached = () => FILES.filter((file) => s.attachedIds.includes(file.id));
	const next = () => FILES.find((file) => !s.attachedIds.includes(file.id));
	const summary = () => `${attached().length} of ${FILES.length} attached`;

	const chip = (file) => Attachment({ size: "xs", class: "max-w-52" },
		AttachmentMedia(file.icon()),
		AttachmentContent(AttachmentTitle(file.name)),
		AttachmentActions(AttachmentAction({
			type: "button",
			"aria-label": `Remove ${file.name}`,
			onclick: () => {
				s.attachedIds = s.attachedIds.filter((value) => value !== file.id);
			}
		}, ICON_REMOVE())));

	return el("div", { class: "mx-auto flex w-full max-w-2xl flex-col gap-2" },
		el("form", { onsubmit: (event) => event.preventDefault() },
			Field(
				FieldLabel({ for: id, class: "sr-only" }, "Message the assistant"),
				InputGroup(
					when(() => attached().length > 0, () => InputGroupAddon({ align: "block-start" },
						AttachmentGroup({ role: "group", "aria-label": "Attached files" },
							list(attached, (file) => file.id, chip)))),
					InputGroupTextarea({
						id,
						placeholder: "Ask about the billing incident...",
						class: "field-sizing-content max-h-32 min-h-10"
					}),
					InputGroupAddon({ align: "block-end" },
						InputGroupButton({
							type: "button",
							size: "icon-sm",
							"aria-label": "Attach a file",
							disabled: () => !next(),
							onclick: () => {
								const file = next();

								if(file) {
									s.attachedIds = [...s.attachedIds, file.id];
								}
							}
						}, ICON_ATTACH()),
						InputGroupText(summary),
						InputGroupButton({ type: "submit", size: "icon-sm", variant: "default", class: "ms-auto" },
							ICON_SEND(),
							el("span", { class: "sr-only" }, "Send")))))),
		el("span", { class: "sr-only", "aria-live": "polite" }, summary));
}
