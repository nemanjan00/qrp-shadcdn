/**
 * reui/alert.js — ReUI's Alert, AlertTitle, AlertDescription, AlertAction.
 * `variant: "default" | "destructive" | "info" | "success" | "warning" | "invert"`.
 * AlertAction sits in a third column (top row) on sm+ and under the text below.
 * Ported from ReUI (https://reui.io/docs/components/alert, MIT, Keenthemes).
 */

import { part, variants, cn } from "../utils/index.js";

export const alertVariants = variants([
	"relative w-full text-sm border has-[>svg]:grid-cols-[calc(var(--spacing)*3)_1fr] grid-cols-[0_1fr] grid gap-y-0.5 items-center [&>svg:not([class*=size-])]:size-4",
	"has-[>[data-slot=alert-title]+[data-slot=alert-description]]:[&_[data-slot=alert-action]]:sm:row-end-3",
	"has-[>[data-slot=alert-title]+[data-slot=alert-description]]:items-start",
	"has-[>[data-slot=alert-title]+[data-slot=alert-description]]:[&_svg]:translate-y-0.5",
	"rounded-lg",
	"px-3",
	"py-2.5",
	"has-[>svg]:gap-x-2.5"
].join(" "), {
	variants: {
		variant: {
			default: "bg-card text-card-foreground",
			destructive: "border-destructive/30 bg-destructive/4 [&>svg]:text-destructive",
			info: "border-info/30 bg-info/4 [&>svg]:text-info",
			success: "border-success/30 bg-success/4 [&>svg]:text-success",
			warning: "border-warning/30 bg-warning/4 [&>svg]:text-warning",
			invert: "border-invert bg-invert text-invert-foreground [&_[data-slot=alert-description]]:text-invert-foreground/70"
		}
	},
	defaultVariants: {
		variant: "default"
	}
});

export const Alert = part("div", "alert", alertVariants, { own: ["variant"], attrs: { role: "alert" } });
export const AlertTitle = part("div", "alert-title", "col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight");
const DISPLAY = /^(block|inline-block|inline|flex|inline-flex|grid|inline-grid|contents|flow-root|list-item|hidden|table)$/;

/**
 * A later `line-clamp-*` drops an earlier display utility (it sets
 * `display: -webkit-box`), as tailwind-merge does: AlertDescription is `grid`,
 * and `class: "line-clamp-1"` must win.
 * TODO(merge.js): utils/merge.js should let line-clamp override display;
 * then this goes away.
 *
 * @param {string|Function} classes class string or thunk
 * @returns {string|Function}
 */
const clampWins = (classes) => {
	if(typeof classes === "function") {
		return () => clampWins(classes());
	}

	const tokens = classes.split(" ");

	return tokens.filter((token, index) => !DISPLAY.test(token) ||
		!tokens.slice(index + 1).some((later) => later.startsWith("line-clamp-"))).join(" ");
};

export const AlertDescription = part("div", "alert-description", (own) => clampWins(cn("text-muted-foreground col-start-2 grid justify-items-start gap-1 text-sm [&_p]:leading-relaxed", own.class)));
export const AlertAction = part("div", "alert-action", "flex gap-1.5 max-sm:col-start-2 max-sm:mt-2 max-sm:justify-start sm:col-start-3 sm:row-start-1 sm:justify-end sm:self-center");
