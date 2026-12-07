// Ported from ReUI's c-attachment-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, when } from "@nemanjan00/qrp";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle, Spinner } from "@nemanjan00/qrp-shadcdn";
import { Check, Clock, FileText, RotateCw, TriangleAlert, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const ICON_QUEUED = () => lucideIcon("clock", Clock, {
	"aria-hidden": "true"
});
const ICON_SCANNING = () => lucideIcon("file-text", FileText, {
	"aria-hidden": "true"
});
const ICON_FAILED = () => lucideIcon("triangle-alert", TriangleAlert, {
	"aria-hidden": "true"
});
const ICON_DONE = () => lucideIcon("check", Check, {
	"aria-hidden": "true"
});
const ICON_RETRY = () => lucideIcon("rotate-cw", RotateCw, {
	"aria-hidden": "true"
});
const ICON_REMOVE = () => lucideIcon("x", X, {
	"aria-hidden": "true"
});


// One node per state, looked up rather than branched, so the row markup is
// identical across all five. The spinner is the only live element and the
// primitive sizes it from the attachment size, not from a class here.
const MEDIA = {
	idle: ICON_QUEUED,
	uploading: () => Spinner(),
	processing: ICON_SCANNING,
	error: ICON_FAILED,
	done: ICON_DONE
};

// Five rows for five states, so the whole vocabulary is on screen at once
// instead of behind a control the reader has to find first.
const QUEUE = [{
	id: "terms",
	name: "annual-plan-terms.pdf",
	note: "Ready to upload",
	detail: "1.2 MB",
	state: "idle"
}, {
	id: "replay",
	name: "session-replay.mp4",
	note: "Uploading",
	detail: "62%",
	state: "uploading"
}, {
	id: "chargebacks",
	name: "chargeback-export.csv",
	note: "Scanning for card numbers",
	detail: "3.1 MB",
	state: "processing"
}, {
	id: "ledger",
	name: "ledger-2024.xlsx",
	note: "Failed",
	detail: "connection dropped",
	state: "error"
}, {
	id: "evidence",
	name: "dispute-evidence.pdf",
	note: "Uploaded",
	detail: "840 KB",
	state: "done"
}];
export default function Pattern() {
	const s = state({
		rows: QUEUE
	});

	// Counted on read instead of tracked alongside rows, so the header can
	// never disagree with the list it is counting.
	const finished = () => s.rows.filter(row => row.state === "done").length;

	// Retry resolves straight to done. A timer would quietly animate the error
	// row away, and the error row is the one this example exists to show. The
	// failure is a dropped connection, so a second attempt plausibly succeeds.
	const retry = id => {
		s.rows = s.rows.map(row => row.id === id ? {
			...row,
			state: "done",
			note: "Uploaded",
			detail: "640 KB"
		} : row);
	};

	// Dismiss drops the row from state and leaves the seed untouched, so the
	// queue comes back whole when the example remounts.
	const dismiss = id => {
		s.rows = s.rows.filter(row => row.id !== id);
	};

	// One row per id; a retried row is rebound in place, so its bindings
	// (state, media, labels) follow the replacement item.
	const renderRow = row => Attachment({
		state: () => row.state,
		class: "w-full"
	}, AttachmentMedia(when(() => row.state, st => MEDIA[st]())), AttachmentContent(AttachmentTitle(() => row.name), AttachmentDescription({
		title: () => `${row.note} (${row.detail})`
	}, () => row.note, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 mx-1.5 inline-block size-1 rounded-full align-middle"
	}), () => row.detail)), AttachmentActions(when(() => row.state === "error", () => AttachmentAction({
		type: "button",
		"aria-label": `Retry ${row.name}`,
		onclick: () => retry(row.id)
	}, ICON_RETRY())), AttachmentAction({
		type: "button",
		"aria-label": () => row.state === "uploading" || row.state === "processing" ? `Cancel upload of ${row.name}` : `Remove ${row.name}`,
		onclick: () => dismiss(row.id)
	}, ICON_REMOVE())));

	return el("div", {
		class: "mx-auto flex w-full max-w-xl flex-col gap-2"
	}, el("p", {
		class: "text-muted-foreground text-xs",
		"aria-live": "polite"
	}, finished, " of ", () => s.rows.length, " uploaded"), list(() => s.rows, row => row.id, renderRow), when(() => s.rows.length === 0, () => el("p", {
		class: "text-muted-foreground text-xs"
	}, "Nothing left in the queue.")));
}
