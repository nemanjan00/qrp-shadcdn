/**
 * components/popover.js — Popover.
 *
 *   Popover(
 *     PopoverTrigger(Button({ variant: "outline" }, "Open popover")),
 *     PopoverContent({ side: "bottom", align: "start" }, …)
 *   )
 *
 * `PopoverAnchor(el)` positions against another element than the trigger.
 * `PopoverClose(child)` closes from inside. Open state as for Dialog.
 * https://ui.shadcn.com/docs/components/popover
 */

import { part, roleMarker } from "../utils/index.js";
import { popupRoot, contentPart } from "../utils/popup.js";

/* Re-placed once the open animation ends.
   TODO(qrp): behaviors/anchored measures the popup with getBoundingClientRect,
   which includes the zoom-in-95 transform of the opening animation, so an
   align "end"/"center" (or flipped) popover lands up to 5% of its size off
   until something repositions it. Measuring the layout box
   (offsetWidth/offsetHeight) would make this hook unnecessary. */
// The pending re-place per content node, dropped on the next open so an open
// whose animation never ends (no animation CSS, reduced motion) leaves no
// listener behind.
const pendingSettle = new WeakMap();

export const Popover = popupRoot("popover", {
	onOpen: ({ content, handle }) => {
		const settle = (event) => {
			if(event.target === content) {
				content.removeEventListener("animationend", settle);
				pendingSettle.delete(content);

				if(handle && handle.update) {
					handle.update();
				}
			}
		};

		if(pendingSettle.has(content)) {
			content.removeEventListener("animationend", pendingSettle.get(content));
		}

		pendingSettle.set(content, settle);
		content.addEventListener("animationend", settle);
	}
});
export const PopoverTrigger = roleMarker("popover-trigger");
export const PopoverAnchor = roleMarker("popover-anchor", "div");
export const PopoverClose = roleMarker("popover-close");

const popoverContent = contentPart("popover-content", "z-50 w-72 origin-(--qrp-transform-origin) rounded-md border bg-popover p-4 text-popover-foreground shadow-md outline-hidden data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95", { align: "center", sideOffset: 4 });

/**
 * Popover content. Like Radix's, it is programmatically focusable
 * (`tabindex="-1"`) so focus can land on it when it holds nothing tabbable.
 *
 * @param {...*} args (props?, ...children)
 * @returns {HTMLElement}
 */
export const PopoverContent = (...args) => {
	const node = popoverContent(...args);

	if(!node.hasAttribute("tabindex")) {
		node.setAttribute("tabindex", "-1");
	}

	return node;
};

export const PopoverHeader = part("div", "popover-header", "flex flex-col gap-1 text-sm");
// A div, as in shadcn's current popover (`as: "h2"` for a heading).
export const PopoverTitle = part("div", "popover-title", "font-medium");
export const PopoverDescription = part("p", "popover-description", "text-muted-foreground");
