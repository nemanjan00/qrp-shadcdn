/**
 * components/attachment.js — Attachment: a file chip (media, title,
 * description, actions) with an upload `state`, plus a scrolling
 * AttachmentGroup. AttachmentTrigger is a full-card button under the actions.
 * https://ui.shadcn.com/docs/components/attachment
 */

import { part, parseArgs, variants } from "../utils/index.js";
import { Button } from "./button.js";

export const attachmentVariants = variants("group/attachment relative flex w-fit max-w-full min-w-0 shrink-0 flex-wrap rounded-xl border bg-card text-card-foreground transition-colors focus-within:ring-1 focus-within:ring-ring/50 has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed", {
	variants: {
		size: {
			default: "gap-2 text-sm has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2",
			sm: "gap-2.5 text-xs has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5",
			xs: "gap-1.5 rounded-lg text-xs has-data-[slot=attachment-content]:px-1.5 has-data-[slot=attachment-content]:py-1 has-data-[slot=attachment-media]:p-1"
		},
		orientation: {
			horizontal: "min-w-40 items-center",
			vertical: "w-24 flex-col has-data-[slot=attachment-content]:w-30"
		}
	},
	defaultVariants: { size: "default", orientation: "horizontal" }
});

export const attachmentMediaVariants = variants("relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground group-data-[orientation=vertical]/attachment:w-full group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-destructive group-data-[orientation=vertical]/attachment:*:data-[slot=spinner]:size-6! [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5", {
	variants: {
		variant: {
			icon: "",
			image: "opacity-60 group-data-[state=done]/attachment:opacity-100 group-data-[state=idle]/attachment:opacity-100 *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover"
		}
	},
	defaultVariants: { variant: "icon" }
});

/**
 * `Attachment({ state, size, orientation }, …)`.
 * `state`: "idle" (dashed, queued) | "uploading" | "processing" | "error" | "done" (default);
 * a thunk keeps it reactive. `size`: "default" | "sm" | "xs".
 * `orientation`: "horizontal" (default) | "vertical" (a thumbnail card).
 */
export const Attachment = part("div", "attachment", attachmentVariants, {
	own: ["state", "size", "orientation"],
	data: (own) => ({
		"data-state": own.state === undefined ? "done" : own.state,
		"data-size": own.size || "default",
		"data-orientation": own.orientation || "horizontal"
	})
});

/** `AttachmentMedia({ variant: "icon" | "image" }, iconOrImg)`. */
export const AttachmentMedia = part("div", "attachment-media", attachmentMediaVariants, {
	own: ["variant"],
	data: (own) => ({ "data-variant": own.variant || "icon" })
});

export const AttachmentContent = part("div", "attachment-content", "max-w-full min-w-0 flex-1 leading-tight group-data-[orientation=vertical]/attachment:px-1");
export const AttachmentTitle = part("span", "attachment-title", "block max-w-full min-w-0 truncate font-medium group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer");
export const AttachmentDescription = part("span", "attachment-description", "mt-0.5 block min-w-0 truncate text-xs text-muted-foreground group-data-[state=error]/attachment:text-destructive/80 max-w-full");
export const AttachmentActions = part("div", "attachment-actions", "relative z-20 flex shrink-0 items-center group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:right-3 group-data-[orientation=vertical]/attachment:gap-1");

/** A Button (ghost, icon-xs by default) for an attachment's actions row. */
export const AttachmentAction = (...args) => {
	const { props, children } = parseArgs(args);

	return Button(Object.assign({ variant: "ghost", size: "icon-xs" }, props, { "data-slot": "attachment-action" }), ...children);
};

const AttachmentTriggerBase = part("button", "attachment-trigger", "absolute inset-0 z-10 outline-none");

/**
 * A full-card hit area (a `<button type="button">` by default, `as` swaps it)
 * that sits under the actions, so the card selects or opens while its own
 * buttons stay clickable. Give it an `aria-label`.
 */
export const AttachmentTrigger = (...args) => {
	const node = AttachmentTriggerBase(...args);

	if(node.tagName === "BUTTON" && !node.hasAttribute("type")) {
		node.setAttribute("type", "button");
	}

	return node;
};

/** A horizontally scrolling, snapping row of Attachments. */
export const AttachmentGroup = part("div", "attachment-group", "flex min-w-0 scroll-fade-x snap-x snap-mandatory scroll-px-1 scrollbar-none gap-3 overflow-x-auto overscroll-x-contain py-1 *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start");
