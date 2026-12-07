/**
 * components/bubble.js — Bubble: a chat message (BubbleContent) with a
 * `variant` and a side (`align: "start" | "end"`), BubbleGroup for consecutive
 * turns from one sender, and BubbleReactions, a pill pinned to an edge.
 * `BubbleContent({ as: "button" | "a" })` makes the bubble itself interactive.
 * https://ui.shadcn.com/docs/components/bubble
 */

import { part, variants } from "../utils/index.js";

export const bubbleVariants = variants("group/bubble relative flex w-fit max-w-[80%] min-w-0 flex-col gap-1 group-data-[align=end]/message:self-end data-[align=end]:self-end data-[variant=ghost]:max-w-full", {
	variants: {
		variant: {
			default: "*:data-[slot=bubble-content]:bg-primary *:data-[slot=bubble-content]:text-primary-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-primary/80",
			secondary: "*:data-[slot=bubble-content]:bg-secondary *:data-[slot=bubble-content]:text-secondary-foreground [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]",
			muted: "*:data-[slot=bubble-content]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)]",
			tinted: "*:data-[slot=bubble-content]:bg-[oklch(from_var(--primary)_0.93_calc(c*0.4)_h)] *:data-[slot=bubble-content]:text-foreground dark:*:data-[slot=bubble-content]:bg-[oklch(from_var(--primary)_0.3_calc(c*0.4)_h)] [&>[data-slot=bubble-content]:is(button,a):hover]:bg-[oklch(from_var(--primary)_0.88_calc(c*0.5)_h)] dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-[oklch(from_var(--primary)_0.35_calc(c*0.5)_h)]",
			outline: "*:data-[slot=bubble-content]:border-border *:data-[slot=bubble-content]:bg-background [&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:text-foreground dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-input/30",
			ghost: "border-none *:data-[slot=bubble-content]:rounded-none *:data-[slot=bubble-content]:bg-transparent *:data-[slot=bubble-content]:p-0 [&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted [&>[data-slot=bubble-content]:is(button,a):hover]:text-foreground dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-muted/50",
			destructive: "*:data-[slot=bubble-content]:bg-destructive/10 *:data-[slot=bubble-content]:text-destructive dark:*:data-[slot=bubble-content]:bg-destructive/20 [&>[data-slot=bubble-content]:is(button,a):hover]:bg-destructive/20 dark:[&>[data-slot=bubble-content]:is(button,a):hover]:bg-destructive/30"
		}
	},
	defaultVariants: { variant: "default" }
});

export const bubbleReactionsVariants = variants("absolute z-10 flex w-fit shrink-0 items-center justify-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-sm ring-3 ring-card has-[button]:p-0", {
	variants: {
		side: {
			top: "top-0 -translate-y-3/4",
			bottom: "bottom-0 translate-y-3/4"
		},
		align: {
			start: "left-3",
			end: "right-3"
		}
	},
	defaultVariants: { side: "bottom", align: "end" }
});

/** Consecutive bubbles from one sender, set tighter than the thread around them. */
export const BubbleGroup = part("div", "bubble-group", "flex min-w-0 flex-col gap-2");

/**
 * `Bubble({ variant, align }, BubbleContent(…), BubbleReactions(…)?)`.
 * `variant`: "default" | "secondary" | "muted" | "tinted" | "outline" | "ghost" | "destructive".
 * `align: "end"` pushes the bubble to the end of a flex column.
 */
export const Bubble = part("div", "bubble", bubbleVariants, {
	own: ["variant", "align"],
	data: (own) => ({ "data-variant": own.variant || "default", "data-align": own.align || "start" })
});

/** The bubble's body. `as: "button"` / `as: "a"` turns it into the control. */
export const BubbleContent = part("div", "bubble-content", "w-fit max-w-full min-w-0 overflow-hidden rounded-xl border border-transparent px-3 py-2 text-sm leading-relaxed wrap-break-word group-data-[align=end]/bubble:self-end [button]:text-left [button,a]:transition-colors [button,a]:outline-none [button,a]:focus-visible:border-ring [button,a]:focus-visible:ring-3 [button,a]:focus-visible:ring-ring/50");

/** `BubbleReactions({ side: "top" | "bottom", align: "start" | "end" }, …)`: a pill on the bubble's edge. */
export const BubbleReactions = part("div", "bubble-reactions", bubbleReactionsVariants, {
	own: ["side", "align"],
	data: (own) => ({ "data-align": own.align || "end", "data-side": own.side || "bottom" })
});
