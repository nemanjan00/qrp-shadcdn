/**
 * reui/alert.js — ReUI's Alert, AlertTitle, AlertDescription, AlertAction.
 * `variant: "default" | "destructive" | "info" | "success" | "warning" | "invert"`.
 * AlertAction sits in a third column (top row) on sm+ and under the text below.
 * Ported from ReUI (https://reui.io/docs/components/alert, MIT, Keenthemes).
 */

import { part, variants } from "../utils/index.js";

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

// `ns: "reui"`: a look restyles these as ReUI's slots, not the stock Alert's of the same name.
export const Alert = part("div", "alert", alertVariants, { own: ["variant"], attrs: { role: "alert" }, ns: "reui" });
export const AlertTitle = part("div", "alert-title", "col-start-2 line-clamp-1 min-h-4 font-medium tracking-tight", { ns: "reui" });
export const AlertDescription = part("div", "alert-description", "text-muted-foreground col-start-2 grid justify-items-start gap-1 text-sm [&_p]:leading-relaxed", { ns: "reui" });
export const AlertAction = part("div", "alert-action", "flex gap-1.5 max-sm:col-start-2 max-sm:mt-2 max-sm:justify-start sm:col-start-3 sm:row-start-1 sm:justify-end sm:self-center");
