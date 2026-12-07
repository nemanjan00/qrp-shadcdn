/**
 * reui/icon-tile.js — IconTile: a square (or round) tile framing one glyph.
 * `variant: "outline" | "elevated" | "soft" | "solid" | "frame"`,
 * `size: "xs" | "sm" | "default" | "lg" | "xl"`, `radius: "default" | "full"`.
 * Every part reads four CSS variables (`--icon-tile-size`, `-icon-size`,
 * `-radius`, `-inset`), so one `class` restyles the whole tile; `soft` and
 * `solid` derive their fills from `currentColor` (retint with `text-*`).
 * `as` swaps the tag (ReUI's `render`), e.g. `as: "a"` for a link tile.
 * Ported from ReUI (https://reui.io/docs/components/icon-tile, MIT, Keenthemes).
 */

import { el } from "@nemanjan00/qrp";
import { parseArgs, pick, variants } from "../utils/index.js";

export const iconTileVariants = variants([
	"relative inline-flex shrink-0 items-center justify-center align-middle",
	"size-(--icon-tile-size) rounded-[var(--icon-tile-radius,min(var(--radius-md),calc(var(--icon-tile-size)/3)))]",
	"[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-(--icon-tile-icon-size)"
].join(" "), {
	variants: {
		variant: {
			outline: "border border-border bg-background dark:bg-input/32",
			elevated: "border-2 border-background bg-muted text-accent-foreground shadow-[0_1px_3px_0_rgb(0_0_0/0.14)] dark:border",
			soft: [
				"isolate p-(--icon-tile-inset) text-primary bg-current/10",
				"after:absolute after:-z-10 after:inset-(--icon-tile-inset)",
				"after:rounded-[calc(var(--icon-tile-radius,min(var(--radius-md),calc(var(--icon-tile-size)/3)))-var(--icon-tile-inset))]",
				"after:border after:border-current/20 after:bg-current/5"
			].join(" "),
			solid: "bg-primary text-primary-foreground",
			frame: [
				"isolate border border-border bg-muted/50 p-(--icon-tile-inset)",
				"after:absolute after:-z-10 after:inset-(--icon-tile-inset)",
				"after:rounded-[calc(var(--icon-tile-radius,min(var(--radius-md),calc(var(--icon-tile-size)/3)))-var(--icon-tile-inset))]",
				"after:border after:border-border after:bg-card after:shadow-xs"
			].join(" ")
		},
		size: {
			xs: "[--icon-tile-size:--spacing(6)] [--icon-tile-icon-size:--spacing(3.5)] [--icon-tile-inset:--spacing(0.5)]",
			sm: "[--icon-tile-size:--spacing(8)] [--icon-tile-icon-size:--spacing(4)] [--icon-tile-inset:--spacing(0.5)]",
			default: "[--icon-tile-size:--spacing(10)] [--icon-tile-icon-size:--spacing(4.5)] [--icon-tile-inset:--spacing(0.75)]",
			lg: "[--icon-tile-size:--spacing(12)] [--icon-tile-icon-size:--spacing(5.5)] [--icon-tile-inset:--spacing(0.75)]",
			xl: "[--icon-tile-size:--spacing(14)] [--icon-tile-icon-size:--spacing(7)] [--icon-tile-inset:--spacing(1)]"
		},
		radius: {
			default: "[--icon-tile-radius:min(var(--radius-md),calc(var(--icon-tile-size)/3))]",
			full: "[--icon-tile-radius:calc(infinity*1px)]"
		}
	},
	defaultVariants: {
		variant: "outline",
		size: "default",
		radius: "default"
	}
});

/**
 * @param {object} [props]
 * @param {("outline"|"elevated"|"soft"|"solid"|"frame")} [props.variant] default "outline"
 * @param {("xs"|"sm"|"default"|"lg"|"xl")} [props.size] default "default"
 * @param {("default"|"full")} [props.radius] default "default"
 * @param {string} [props.as] tag to render instead of <span>
 * @param {...*} children the glyph
 * @returns {HTMLElement}
 */
export const IconTile = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["as", "class", "variant", "size", "radius"]);
	const variant = own.variant === undefined ? "outline" : own.variant;
	const size = own.size === undefined ? "default" : own.size;

	return el(own.as || "span", Object.assign({
		"data-slot": "icon-tile",
		"data-variant": variant,
		"data-size": size
	}, rest, {
		class: iconTileVariants({ variant, size, radius: own.radius, class: own.class })
	}), ...children);
};
