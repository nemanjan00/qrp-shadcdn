/**
 * components/hover-card.js — HoverCard: a preview card on hover, for sighted
 * users (it stays open while the pointer is over the card).
 * `HoverCard({ openDelay = 700, closeDelay = 300 })`.
 * https://ui.shadcn.com/docs/components/hover-card
 */

import { effect } from "@nemanjan00/qrp";
import { roleMarker } from "../utils/index.js";
import { popupRoot, contentPart } from "../utils/popup.js";

const TABBABLE = "a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1']), [contenteditable='true']";

/**
 * Radix's HoverCard semantics on top of the shared hover popup: the card is a
 * visual preview, so the trigger is neither described by it (no
 * aria-describedby, unlike a Tooltip) nor "delayed-open" — its data-state is
 * plain open/closed.
 */
const setup = ({ triggers, open }) => {
	triggers.forEach((trigger) => trigger.removeAttribute("aria-describedby"));

	effect(() => {
		const state = open.get() ? "open" : "closed";

		triggers.forEach((trigger) => trigger.setAttribute("data-state", state));
	});
};

/** Keyboard users never land inside the card (Radix: tabbables get tabindex -1). */
const onOpen = ({ content }) => {
	content.querySelectorAll(TABBABLE).forEach((node) => node.setAttribute("tabindex", "-1"));
};

export const HoverCard = popupRoot("hover-card", { role: null, mode: "hover", focus: false, openDelay: 700, closeDelay: 300, interactive: true, setup, onOpen });
export const HoverCardTrigger = roleMarker("hover-card-trigger", "a");

export const HoverCardContent = contentPart("hover-card-content", "z-50 w-64 origin-(--qrp-transform-origin) rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95", { align: "center", sideOffset: 4 });
