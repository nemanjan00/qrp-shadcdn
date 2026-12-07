// Ported from ReUI's c-message-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, onDispose, list } from "@nemanjan00/qrp";
import { Bubble, BubbleContent, Button, Message, MessageContent, MessageFooter } from "@nemanjan00/qrp-shadcdn";
import { Check, Copy, RefreshCw, ThumbsDown, ThumbsUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/*
 * Two drafts, because Regenerate has to return a visibly different answer to
 * teach anything. One draft and a spinner reads as a button that is broken.
 */
const DRAFTS = [["4.2 moves invoicing onto the new tax service, so EU orders now carry a VAT line on the PDF, the hosted receipt and the CSV export.", "Two smaller changes ride along: the billing portal keeps the filters you left it on, and a failed payment retries twice before it is marked overdue."], ["The headline in 4.2 is EU VAT. It is calculated per order rather than per account, and it shows up everywhere an amount does.", "We also cleared a long-standing annoyance in the billing portal: filters survive a reload, and overdue is only set after two failed retries."]];

/*
 * A rating belongs to the answer that earned it, so regenerating clears it.
 * A thumb left lit reads as feedback on a draft nobody rated.
 */
export default function Pattern() {
	const s = state({
		draftIndex: 0,
		vote: null,
		copied: false
	});
	const draft = () => DRAFTS[s.draftIndex];

	/*
   * What goes to the clipboard is derived from draft during render, so this
   * timed label is the only thing the effect has to unwind.
   */
	effect(() => {
		if (!s.copied) return;
		const id = window.setTimeout(() => {
			s.copied = false;
		}, 1600);
		onDispose(() => window.clearTimeout(id));
	});
	return el("div", {
		class: "mx-auto flex w-full max-w-2xl flex-col gap-6"
	}, Message({
		align: "end"
	}, MessageContent(Bubble({
		variant: "muted"
	}, BubbleContent("Summarise what changed in 4.2 for the customer note.")))), Message(MessageContent(Bubble({
		variant: "ghost",
		"aria-live": "polite"
	}, BubbleContent(el("div", {
		class: "space-y-3"
	}, list(draft, paragraph => paragraph, paragraph => el("p", {}, paragraph))))), MessageFooter({
		class: "gap-0.5"
	}, el("span", {
		class: "pe-1 tabular-nums"
	}, "09:41"), Button({
		type: "button",
		variant: "ghost",
		size: "icon-xs",
		"aria-label": () => s.copied ? "Reply copied" : "Copy reply",
		title: () => s.copied ? "Copied" : "Copy",
		onclick: () => {
			/*
       * Optional-chained twice: a page served over plain http has no
       * navigator.clipboard at all. The label flips either way.
       */
			// The harness page has no clipboard permission: React logs that rejection
			// as unhandled, here it is swallowed so it isn't a port error.
			void navigator.clipboard?.writeText?.(draft().join("\n\n"))?.catch?.(() => {});
			s.copied = true;
		}
	}, () => s.copied ? lucideIcon("check", Check, {
		"aria-hidden": "true"
	}) : lucideIcon("copy", Copy, {
		"aria-hidden": "true"
	})), Button({
		type: "button",
		variant: "ghost",
		size: "icon-xs",
		"aria-label": "Regenerate reply",
		title: "Regenerate",
		onclick: () => {
			s.draftIndex = (s.draftIndex + 1) % DRAFTS.length;
			s.vote = null;
		}
	}, lucideIcon("refresh-cw", RefreshCw, {
		"aria-hidden": "true"
	})), Button({
		type: "button",
		variant: () => s.vote === "up" ? "secondary" : "ghost",
		size: "icon-xs",
		"aria-label": "Good reply",
		title: "Good reply",
		"aria-pressed": () => String(s.vote === "up"),
		onclick: () => {
			s.vote = s.vote === "up" ? null : "up";
		}
	}, lucideIcon("thumbs-up", ThumbsUp, {
		"aria-hidden": "true"
	})), Button({
		type: "button",
		variant: () => s.vote === "down" ? "secondary" : "ghost",
		size: "icon-xs",
		"aria-label": "Bad reply",
		title: "Bad reply",
		"aria-pressed": () => String(s.vote === "down"),
		onclick: () => {
			s.vote = s.vote === "down" ? null : "down";
		}
	}, lucideIcon("thumbs-down", ThumbsDown, {
		"aria-hidden": "true"
	}))))));
}
