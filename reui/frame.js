/**
 * reui/frame.js — ReUI's Frame: a muted shell around one or more panels.
 * Frame takes `variant: "default" | "inverse" | "ghost"`,
 * `spacing: "xs" | "sm" | "default" | "lg"`, `stacked` (panels join into one
 * column) and `dense` (panels sit flush); FramePanel takes `fit` (size to
 * content instead of growing). FrameHeader/FrameFooter are the panel bars,
 * FrameTitle/FrameDescription their text.
 * Ported from ReUI (https://reui.io/docs/components/frame, MIT, Keenthemes).
 */

import { part, variants, cn, read } from "../utils/index.js";

const frameClasses = variants([
	"relative flex flex-col bg-muted/50 gap-(--frame-gap) px-(--frame-px) py-(--frame-py) rounded-(--frame-radius)",
	"[--frame-radius:var(--radius-xl)]",
	"[--frame-gap:--spacing(0.75)] [--frame-px:--spacing(0.75)] [--frame-py:--spacing(0.75)] [--frame-panel-header-gap:0rem] [--frame-panel-footer-gap:--spacing(1)]",
	"[--frame-panel-px-adjust:0px] [--frame-panel-py-adjust:0px] [--frame-panel-header-px-adjust:0px] [--frame-panel-header-py-adjust:0px] [--frame-panel-footer-px-adjust:0px] [--frame-panel-footer-py-adjust:0px]",
	"[--frame-panel-px:calc(var(--frame-panel-px-base)+var(--frame-panel-px-adjust))] [--frame-panel-py:calc(var(--frame-panel-py-base)+var(--frame-panel-py-adjust))] [--frame-panel-header-px:calc(var(--frame-panel-header-px-base)+var(--frame-panel-header-px-adjust))] [--frame-panel-header-py:calc(var(--frame-panel-header-py-base)+var(--frame-panel-header-py-adjust))] [--frame-panel-footer-px:calc(var(--frame-panel-footer-px-base)+var(--frame-panel-footer-px-adjust))] [--frame-panel-footer-py:calc(var(--frame-panel-footer-py-base)+var(--frame-panel-footer-py-adjust))]",
	"[--frame-panel-bg:var(--color-card)] [--frame-panel-border-color:var(--color-border)] [--frame-border-color:var(--color-border)]",
	"[--frame-panel-radius:calc(var(--frame-radius)-var(--frame-px)-1px)]"
].join(" "), {
	variants: {
		variant: {
			default: "border border-[var(--frame-border-color)] bg-clip-padding",
			inverse: "[--frame-panel-bg:color-mix(in_oklch,var(--color-muted)_40%,transparent)] border border-[var(--frame-border-color)] bg-background bg-clip-padding",
			ghost: "[--frame-panel-radius:calc(var(--frame-radius)-var(--frame-px))]"
		},
		spacing: {
			xs: "[--frame-panel-px-base:--spacing(2)] [--frame-panel-py-base:--spacing(2)] [--frame-panel-header-px-base:--spacing(2)] [--frame-panel-header-py-base:--spacing(0.5)] [--frame-panel-footer-px-base:--spacing(2)] [--frame-panel-footer-py-base:--spacing(0.5)]",
			sm: "[--frame-panel-px-base:--spacing(3)] [--frame-panel-py-base:--spacing(3.5)] [--frame-panel-header-px-base:--spacing(3)] [--frame-panel-header-py-base:--spacing(1.5)] [--frame-panel-footer-px-base:--spacing(3)] [--frame-panel-footer-py-base:--spacing(1.5)]",
			default: "[--frame-panel-px-base:--spacing(4)] [--frame-panel-py-base:--spacing(4)] [--frame-panel-header-px-base:--spacing(4)] [--frame-panel-header-py-base:--spacing(2)] [--frame-panel-footer-px-base:--spacing(4)] [--frame-panel-footer-py-base:--spacing(2)]",
			lg: "[--frame-panel-px-base:--spacing(5)] [--frame-panel-py-base:--spacing(5)] [--frame-panel-header-px-base:--spacing(5)] [--frame-panel-header-py-base:--spacing(2.5)] [--frame-panel-footer-px-base:--spacing(5)] [--frame-panel-footer-py-base:--spacing(2.5)]"
		},
		stacked: {
			true: [
				"gap-0 *:has-[+[data-slot=frame-panel]]:rounded-b-none",
				"*:has-[+[data-slot=frame-panel]]:before:hidden",
				"*:[[data-slot=frame-panel]+[data-slot=frame-panel]]:rounded-t-none",
				"*:[[data-slot=frame-panel]+[data-slot=frame-panel]]:border-t-0"
			].join(" "),
			false: [
				"data-[spacing=sm]:*:[[data-slot=frame-panel]+[data-slot=frame-panel]]:mt-0.5",
				"data-[spacing=default]:*:[[data-slot=frame-panel]+[data-slot=frame-panel]]:mt-1",
				"data-[spacing=lg]:*:[[data-slot=frame-panel]+[data-slot=frame-panel]]:mt-2"
			].join(" ")
		},
		dense: {
			true: "p-0 gap-0 border-[var(--frame-border-color)] [--frame-panel-radius:var(--frame-radius)] [&_[data-slot=frame-panel]]:-mx-px [&_[data-slot=frame-panel]]:before:hidden [&_[data-slot=frame-panel]:last-child]:-mb-px [&:not(:has([data-slot=frame-panel-header]))_[data-slot=frame-panel]:is(:first-child)]:-mt-px",
			false: ""
		}
	},
	defaultVariants: {
		variant: "default",
		spacing: "default",
		stacked: false,
		dense: false
	}
});

const ARBITRARY_PROPERTY = /^(.*?)\[(--[\w-]+):.*\]$/;

/**
 * Last-wins for arbitrary custom properties (`[--frame-radius:…]`): a later
 * class setting the same property under the same variants drops the earlier,
 * as tailwind-merge does. Frame is built on overriding these (the `dense` and
 * `ghost` variants, a caller's `[--frame-radius:…]`).
 * TODO(merge.js): utils/merge.js should group arbitrary properties by name;
 * then this goes away.
 *
 * @param {string|Function} classes class string or thunk
 * @returns {string|Function}
 */
const lastPropertyWins = (classes) => {
	if(typeof classes === "function") {
		return () => lastPropertyWins(classes());
	}

	const tokens = classes.split(" ");
	const keyOf = (token) => {
		const match = ARBITRARY_PROPERTY.exec(token);

		return match ? match[1] + match[2] : null;
	};

	return tokens.filter((token, index) => {
		const key = keyOf(token);

		return !key || !tokens.slice(index + 1).some((later) => keyOf(later) === key);
	}).join(" ");
};

/**
 * Frame classes, cva-style: `variant`, `spacing`, `stacked`, `dense`, `class`.
 *
 * @param {object} [props]
 * @returns {string|Function}
 */
export const frameVariants = (props) => lastPropertyWins(frameClasses(props));

/**
 * @param {object} [props]
 * @param {("default"|"inverse"|"ghost")} [props.variant]
 * @param {("xs"|"sm"|"default"|"lg")} [props.spacing] panel padding scale; also set as `data-spacing`
 * @param {boolean} [props.stacked] join panels into one column
 * @param {boolean} [props.dense] drop the frame padding, panels sit flush
 */
export const Frame = part("div", "frame", frameVariants, {
	own: ["variant", "spacing", "stacked", "dense"],
	data: (own) => (own.spacing === undefined ? {} : { "data-spacing": own.spacing })
});

export const FramePanel = part("div", "frame-panel", (own) => lastPropertyWins(cn(
	"relative overflow-hidden rounded-(--frame-panel-radius) border border-(--frame-panel-border-color) bg-(--frame-panel-bg) bg-clip-padding shadow-xs",
	typeof own.fit === "function" ? () => (read(own.fit) ? "" : "grow") : !own.fit && "grow",
	"before:pointer-events-none before:absolute before:inset-0 before:rounded-[calc(var(--frame-panel-radius)-1px)] before:shadow-black/5",
	"dark:bg-clip-border dark:before:shadow-white/5",
	"px-(--frame-panel-px) py-(--frame-panel-py)",
	own.class
)), { own: ["fit"] });

export const FrameHeader = part("header", "frame-panel-header", "flex flex-col gap-(--frame-panel-header-gap) px-(--frame-panel-header-px) py-(--frame-panel-header-py)");
export const FrameTitle = part("div", "frame-panel-title", "text-sm font-semibold");
export const FrameDescription = part("div", "frame-panel-description", "text-muted-foreground text-sm");
export const FrameFooter = part("footer", "frame-panel-footer", "flex flex-col gap-(--frame-panel-footer-gap) px-(--frame-panel-footer-px) py-(--frame-panel-footer-py)");
