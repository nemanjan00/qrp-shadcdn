/**
 * components/tooltip.js — Tooltip.
 *
 *   Tooltip(TooltipTrigger(Button({ variant: "outline" }, "Hover")), TooltipContent("Add to library"))
 *
 * Opens on hover or keyboard focus. `Tooltip({ delayDuration: 300 })` delays
 * opening (shadcn's default is 0). `TooltipProvider` is accepted for
 * copy-paste compatibility and simply renders its children.
 *
 * A single element child of `TooltipTrigger` becomes the trigger (shadcn's
 * `asChild`, the default). `TooltipTrigger({ asChild: false }, Icon())` wraps
 * it in a trigger `<button>` instead, like Radix without `asChild`.
 * https://ui.shadcn.com/docs/components/tooltip
 */

import { el } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, roleMarker, fragmentOf } from "../utils/index.js";
import { popupRoot, contentPart } from "../utils/popup.js";

export const Tooltip = popupRoot("tooltip", { role: "tooltip", mode: "hover", focus: false, closeDelay: 0, openState: "delayed-open", pressCloses: true });
const markTrigger = roleMarker("tooltip-trigger");

/**
 * `TooltipTrigger(child)` marks `child`; `TooltipTrigger({ asChild: true }, child)`
 * also gives it the trigger's `data-slot` (Radix's Slot merge);
 * `TooltipTrigger({ asChild: false }, …)` always wraps the children in a
 * trigger `<button>`.
 *
 * @param {object} [props] el() props plus `asChild` (default true)
 * @param {...*} children
 * @returns {Element}
 */
export const TooltipTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [mode, triggerProps] = pick(props, ["asChild"]);

	if(mode.asChild !== false) {
		return markTrigger(Object.assign({ asChild: mode.asChild }, triggerProps), ...children);
	}

	// TODO(qrp-shadcdn): roleMarker() could take `asChild: false` itself, for every trigger.
	const [own, rest] = pick(triggerProps, ["as", "class"]);
	const tag = own.as || "button";

	return el(tag, Object.assign(tag === "button" ? { type: "button" } : {}, { "data-slot": "tooltip-trigger", "data-qs-role": "tooltip-trigger" }, rest, { class: cn(own.class) }), ...children);
};

/**
 * Radix's TooltipPrimitive.Arrow: a bare positioning span around an <svg>. The
 * span covers the content box so the svg (new-york's rotated square) can sit
 * on whichever edge faces the trigger. Its offsets make up for radix-vega's
 * `translate-y-[calc(-50%_-_2px)]`, kept so the arrow carries Radix's classes.
 */
const arrow = () => el("span", { "data-qs-role": "tooltip-arrow", style: "position:absolute;inset:0;pointer-events:none" },
	el("svg", {
		width: "10",
		height: "5",
		viewBox: "0 0 30 10",
		preserveAspectRatio: "none",
		class: "absolute z-50 size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground group-data-[side=top]/tooltip:-bottom-[11px] group-data-[side=top]/tooltip:left-[calc(50%-5px)] group-data-[side=bottom]/tooltip:top-[3px] group-data-[side=bottom]/tooltip:left-[calc(50%-5px)] group-data-[side=left]/tooltip:top-[calc(50%+2px)] group-data-[side=left]/tooltip:-right-1 group-data-[side=right]/tooltip:top-[calc(50%+2px)] group-data-[side=right]/tooltip:-left-1"
	}, el("polygon", { points: "0,0 30,0 15,10" })));

export const TooltipContent = contentPart("tooltip-content", "group/tooltip z-50 w-fit origin-(--qrp-transform-origin) animate-in rounded-md bg-foreground px-3 py-1.5 text-xs text-balance text-background fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95", { side: "top", sideOffset: 6 }, arrow);

export const TooltipProvider = (...args) => fragmentOf(parseArgs(args).children);
