/**
 * reui/icon-stack.js — IconStack: three skewed isometric cards stacked with a
 * soft shadow, the children (usually one icon) drawn on the front card. The
 * stack takes its tint from `currentColor` (a `text-*` class retints it); size
 * it with `h-*`/`w-*`. `--icon-stack-content-x`/`-y` (style) move the content.
 * Ported from ReUI (https://reui.io/docs/components/icon-stack, MIT, Keenthemes).
 */

import { el } from "@nemanjan00/qrp";
import { parseArgs, pick, cn } from "../utils/index.js";

const CONTENT_POSITION = {
	"--icon-stack-content-x": "71%",
	"--icon-stack-content-y": "58%"
};

const LAYER_EDGE = "M42.2538 2.046C41.4408 1.6325 40.3965 1.6677 39.2612 2.2424L7.9616 18.1934C5.3895 19.5039 3.301 23.1064 3.301 26.2322V64.3226C3.301 66.0677 3.9458 67.2943 4.962 67.8199L1.8363 66.229C0.8201 65.7104 0.1753 64.4771 0.1753 62.732V24.6412C0.1753 21.5085 2.2638 17.913 4.8359 16.6024L36.1355 0.6515C37.2778 0.0698 38.322 0.0416 39.128 0.4551L42.2538 2.046Z";
const LAYER_FACE = "M42.2545 2.0456C43.2707 2.5643 43.9155 3.7979 43.9155 5.543V43.6337C43.9155 46.7665 41.827 50.3616 39.2549 51.6722L7.9554 67.6235C6.813 68.2052 5.7687 68.2331 4.9628 67.8196C3.9465 67.301 3.3018 66.0673 3.3018 64.3222V26.2318C3.3018 23.0991 5.3903 19.5036 7.9624 18.193L39.2619 2.2421C40.4043 1.6604 41.4486 1.6321 42.2545 2.0456Z";

const LAYERS = [
	{ opacity: "0.4", x: 0, y: 0, active: false },
	{ opacity: "0.6", x: 13.65, y: 6.04, active: false },
	{ opacity: "0.8", x: 27.32, y: 12.08, active: true }
];

const layerPath = (d, active) => el("path", {
	"data-slot": "icon-stack-layer",
	d,
	stroke: "currentColor",
	"stroke-opacity": active ? "0.3" : "0.2",
	"stroke-width": "0.5",
	"stroke-linecap": "round",
	"stroke-linejoin": "round"
});

const layer = ({ opacity, x, y, active }) => el("g", { opacity, transform: `translate(${x} ${y})` },
	layerPath(LAYER_EDGE, active),
	layerPath(LAYER_FACE, active));

const mergeStyle = (style) => {
	if(typeof style === "string") {
		const vars = Object.keys(CONTENT_POSITION).map((key) => `${key}: ${CONTENT_POSITION[key]}`).join("; ");

		return `${vars}; ${style}`;
	}

	return Object.assign({}, CONTENT_POSITION, style);
};

/**
 * @param {object} [props] el() props; `style` (object or string) is merged over the content position vars
 * @param {...*} children drawn centred on the front card
 * @returns {HTMLElement}
 */
export const IconStack = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "style"]);
	const hasChildren = children.some((child) => child !== null && child !== undefined && child !== false);

	return el("div", Object.assign({ "data-slot": "icon-stack" }, rest, {
		class: cn("text-foreground **:data-[slot=icon-stack-layer]:fill-background relative h-20 w-18", own.class),
		style: mergeStyle(own.style)
	}),
	el("svg", { "aria-hidden": "true", viewBox: "0 0 72 81", fill: "none", class: "h-full w-full overflow-visible" },
		el("ellipse", { cx: "36", cy: "76", rx: "30", ry: "7", fill: "currentColor", "fill-opacity": "0.055", class: "blur-[4px]" }),
		...LAYERS.map(layer)),
	hasChildren
		? el("div", {
			"data-slot": "icon-stack-content",
			class: "text-muted-foreground pointer-events-none absolute top-[var(--icon-stack-content-y)] left-[var(--icon-stack-content-x)] flex -translate-x-1/2 -translate-y-1/2 scale-x-90 -skew-y-26 items-center justify-center"
		}, ...children)
		: null);
};
