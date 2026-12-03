// Draws a lucide icon (from the framework-agnostic `lucide` package) with the
// same markup lucide-react produces: <svg class="lucide lucide-<slug> …">.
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
