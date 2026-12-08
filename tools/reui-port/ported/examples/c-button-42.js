// Ported from ReUI's c-button-42 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state, onDispose } from "@nemanjan00/qrp";
import { Button, Tooltip, TooltipContent, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { Check, Copy } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const COPIED_FOR = 1500;

/* ReUI's useCopyToClipboard: `copied` turns true once the text is on the
   clipboard and back to false after `timeout` ms. */
const copyToClipboard = (timeout) => {
	const s = state({ copied: false });
	const timers = new Set();

	onDispose(() => timers.forEach(clearTimeout));

	const copy = (value) => {
		if(!navigator.clipboard || !navigator.clipboard.writeText || !value) {
			return;
		}

		navigator.clipboard.writeText(value).then(() => {
			s.copied = true;

			const timer = setTimeout(() => {
				timers.delete(timer);
				s.copied = false;
			}, timeout);

			timers.add(timer);
		}, console.error);
	};

	return { copied: () => s.copied, copy };
};

export default function Pattern() {
	const clipboard = copyToClipboard(COPIED_FOR);

	// Radix's Slot gives the Button the trigger's slot; qrp-shadcdn's asChild
	// keeps the child's own unless it is passed.
	return Tooltip(TooltipTrigger({
		"data-slot": "tooltip-trigger"
	}, Button({
		size: "icon",
		variant: "outline",
		"aria-label": () => (clipboard.copied() ? "Copied" : "Copy"),
		onclick: () => clipboard.copy("https://reui.io")
	}, () => (clipboard.copied()
		? lucideIcon("check", Check, { "aria-hidden": "true" })
		: lucideIcon("copy", Copy, { "aria-hidden": "true" })))),
	TooltipContent(() => (clipboard.copied() ? "Copied" : "Copy link")));
}
