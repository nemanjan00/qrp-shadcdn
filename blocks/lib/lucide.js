// Draws a lucide icon (from the framework-agnostic `lucide` package, ISC)
// with the markup lucide-react produces: <svg class="lucide lucide-<slug> …">.
// The blocks' one shared helper; installed with them as `lib/lucide.js`.
import { el } from "@nemanjan00/qrp";
import { cn } from "@nemanjan00/qrp-shadcdn";

const DEFAULTS = {
	xmlns: "http://www.w3.org/2000/svg",
	width: "24",
	height: "24",
	viewBox: "0 0 24 24",
	fill: "none",
	stroke: "currentColor",
	"stroke-width": "2",
	"stroke-linecap": "round",
	"stroke-linejoin": "round",
	"aria-hidden": "true"
};

const kebab = (name) => name
	.replace(/([a-z0-9])([A-Z])/g, "$1-$2")
	.replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
	.replace(/([a-zA-Z])(\d)/g, "$1-$2")
	.toLowerCase();

/**
 * @param {string} slug  kebab-case lucide name, e.g. "chevron-down"
 * @param {Array} iconNode  the icon export from `lucide`, e.g. ChevronDown
 * @param {object} [props]  el() props; `class` is merged
 */
export const lucideIcon = (slug, iconNode, props = {}) => {
	const rest = Object.fromEntries(Object.entries(props).filter(([key]) => key !== "class"));
	return el("svg", { ...DEFAULTS, ...rest, class: cn(`lucide lucide-${slug}`, props.class) },
		...iconNode.map(([tag, attributes]) => el(tag, attributes)));
};

/**
 * Turns `lucide` icon nodes into icon components: `const { Bell } =
 * icons({ Bell })` then `Bell({ class: "size-4" })`. Data can hold the
 * component (`{ icon: Bell }`) and draw it later.
 * @param {Record<string, Array>} nodes  e.g. `{ Bell, Search }` from "lucide"
 * @returns {Record<string, (props?: object) => SVGElement>}
 */
export const icons = (nodes) => Object.fromEntries(Object.entries(nodes)
	.map(([name, node]) => [name, (props) => lucideIcon(kebab(name), node, props)]));
