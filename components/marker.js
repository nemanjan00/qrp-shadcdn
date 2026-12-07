/**
 * components/marker.js — Marker: a one-line status row in a log or transcript
 * (a tool call, a phase divider, a finished step). `variant: "default" |
 * "separator" | "border"`; `as: "a" | "button"` makes the whole row the
 * control (shadcn's `render`). MarkerIcon is hidden from assistive tech, so
 * MarkerContent alone has to read as a complete line.
 *
 *   Marker({ variant: "separator" }, MarkerContent("Planning"))
 *   Marker(MarkerIcon(SearchIcon()), MarkerContent("Searched 214 files"))
 *
 * https://ui.shadcn.com/docs/components/marker
 */

import { part, variants } from "../utils/index.js";

export const markerVariants = variants("group/marker relative flex min-h-4 w-full items-center gap-2 text-left text-sm text-muted-foreground [&_svg:not([class*='size-'])]:size-4 [a]:underline [a]:underline-offset-3 [a]:hover:text-foreground", {
	variants: {
		variant: {
			default: "",
			separator: "before:mr-1 before:h-px before:min-w-0 before:flex-1 before:bg-border after:ml-1 after:h-px after:min-w-0 after:flex-1 after:bg-border",
			border: "border-b border-border pb-2"
		}
	},
	defaultVariants: { variant: "default" }
});

/** `Marker({ variant, as }, …)`: the row. */
export const Marker = part("div", "marker", markerVariants, {
	own: ["variant"],
	data: (own) => ({ "data-variant": own.variant || "default" })
});

/** The leading icon slot, hidden from assistive tech with its subtree. */
export const MarkerIcon = part("span", "marker-icon", "size-4 shrink-0 [&_svg:not([class*='size-'])]:size-4", {
	attrs: { "aria-hidden": "true" }
});

/** The row's text. Centered between the rules of a separator row. */
export const MarkerContent = part("span", "marker-content", "min-w-0 wrap-break-word group-data-[variant=separator]/marker:flex-none group-data-[variant=separator]/marker:text-center *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground");
