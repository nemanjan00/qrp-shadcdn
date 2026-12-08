/**
 * utils/layer.js — the lifecycle of everything that floats: dialogs, sheets,
 * popovers, menus, tooltips, selects.
 *
 * A layer is portaled to <body>, gets `data-state="open"`, and on close flips
 * to `data-state="closed"`, waits for the exit animation, then leaves the DOM.
 * The hard parts are qrp's own behaviors:
 *
 * - `dismissable` keeps every open layer in ONE stack, so nesting behaves:
 *   Escape dismisses only the topmost layer, and a pointerdown dismisses layers
 *   from the top down until it reaches the layer it landed in (a click inside a
 *   popover above a dialog closes neither; a click on the dialog closes just
 *   the popover). A modal layer stops the walk.
 * - `anchored` places popups (side/align, flip + shift, `--qrp-*` CSS vars).
 * - `portal` records the trigger as the content's owner, so qrp contexts
 *   resolve from inside an overlay exactly as from inside its trigger.
 */

import { scoped, untracked, effect, onDispose } from "@nemanjan00/qrp";
import { trapFocus } from "@nemanjan00/qrp/behaviors/trap-focus";
import { dismissable } from "@nemanjan00/qrp/behaviors/dismissable";
import { anchored } from "@nemanjan00/qrp/behaviors/anchored";
import { portal } from "@nemanjan00/qrp/behaviors/portal";
import { animateOut, controllable } from "./index.js";

// shadcn/Radix popup defaults that differ from qrp anchored's.
const PLACEMENT_DEFAULTS = { align: "center", collisionPadding: 8 };

// --- modal scroll lock ------------------------------------------------------
//
// overflow:hidden alone shifts the layout when the scrollbar disappears and is
// ignored by iOS Safari's touch scrolling. Like Radix (react-remove-scroll):
// pad the body by the scrollbar width, and block wheel/touch scrolling that
// doesn't start inside an open modal's content.

let scrollLocks = 0;
let savedBody = null;

// Every open layer's content — the modal's AND popups opened while it is up (a
// Select list in a Dialog is portaled to <body>, outside the dialog). Radix
// calls these "shards". A modal's backdrop isn't content, so it stays blocked.
const layerContents = new Set();

const insideLayer = (target) => [...layerContents].some((content) => content.contains(target));

const blockScroll = (event) => {
	if(!insideLayer(event.target)) {
		event.preventDefault();
	}
};

const lockScroll = () => {
	if(scrollLocks === 0) {
		const body = document.body;
		const gap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);

		savedBody = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
		body.style.overflow = "hidden";

		if(gap > 0) {
			const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;

			body.style.paddingRight = `${padding + gap}px`;
		}

		document.addEventListener("wheel", blockScroll, { passive: false });
		document.addEventListener("touchmove", blockScroll, { passive: false });
	}

	scrollLocks += 1;
};

const unlockScroll = () => {
	scrollLocks = Math.max(0, scrollLocks - 1);

	if(scrollLocks === 0 && savedBody) {
		document.body.style.overflow = savedBody.overflow;
		document.body.style.paddingRight = savedBody.paddingRight;
		savedBody = null;
		document.removeEventListener("wheel", blockScroll);
		document.removeEventListener("touchmove", blockScroll);
	}
};

// --- modal inert background -------------------------------------------------
//
// aria-modal + a focus trap still let a screen reader's virtual cursor walk
// behind the dialog. Like Radix's hideOthers: while a modal is open, every other
// top-level child of <body> is `inert` (unfocusable, unclickable, hidden from
// assistive tech). Reference-counted, so nested modals stack and an element
// that was inert before is left as it was.

const inertCounts = new Map();
/** Duck-typed `inside` node for qrp's dismissable: any [data-qs-keep] region. */
const KEPT_REGIONS = {
	contains: (target) => Boolean(target && target.closest && target.closest("[data-qs-keep]"))
};

const SKIP_TAGS = ["SCRIPT", "STYLE", "TEMPLATE", "LINK", "META"];

const markInert = (node) => {
	const count = inertCounts.get(node);

	if(count === undefined) {
		inertCounts.set(node, node.hasAttribute("inert") ? Infinity : 1);
		node.setAttribute("inert", "");
	} else {
		inertCounts.set(node, count + 1);
	}
};

const unmarkInert = (node) => {
	const count = inertCounts.get(node);

	if(count === undefined || count === Infinity) {
		return;
	}

	if(count <= 1) {
		inertCounts.delete(node);
		node.removeAttribute("inert");
	} else {
		inertCounts.set(node, count - 1);
	}
};

/**
 * Mark everything inert except `keep` and anything marked `data-qs-keep` (the
 * toast region — a "Saved" toast fired from a dialog must stay clickable and
 * announced). Like Radix's hideOthers it walks down from <body>: a branch that
 * contains a kept node is descended into, everything beside it is marked.
 */
const hideOthers = (keepNodes) => {
	const keep = keepNodes.filter(Boolean).concat([...document.querySelectorAll("[data-qs-keep]")]);
	const marked = [];

	const walk = (parent) => [...parent.children].forEach((child) => {
		if(SKIP_TAGS.includes(child.tagName) || keep.includes(child)) {
			return;
		}

		if(keep.some((node) => child.contains(node))) {
			walk(child);
			return;
		}

		markInert(child);
		marked.push(child);
	});

	walk(document.body);

	return () => marked.forEach(unmarkInert);
};

// Closes still waiting for their exit animation, by content node. Reopening the
// same content (Dialog reuses its node) must finish that close first — else its
// late portal-undo removes the node from under the new layer.
const pendingCloses = new WeakMap();

const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

/**
 * Non-modal focus: move focus into the layer, and on release put it back —
 * but only if it is still inside (the user may have tabbed away on purpose).
 */
const moveFocus = (content) => {
	const previous = document.activeElement;
	// The first tabbable node, as Radix's FocusScope picks it: a focusable
	// node taken out of the Tab order (tabindex="-1", e.g. a calendar's
	// unselected days or a nav button with nowhere to go) is skipped.
	const tabbable = Array.from(content.querySelectorAll(FOCUSABLE)).find((node) => node.tabIndex >= 0);
	const target = content.querySelector("[data-autofocus]") || tabbable || content;

	if(target === content && !content.hasAttribute("tabindex")) {
		content.setAttribute("tabindex", "-1");
	}

	target.focus({ preventScroll: true });

	return () => {
		if(content.contains(document.activeElement) && previous && previous.focus) {
			previous.focus({ preventScroll: true });
		}
	};
};

const setState = (nodes, value) => nodes.forEach((node) => node.setAttribute("data-state", value));

/**
 * Show `content` (and `extras`, e.g. an overlay) as a layer.
 *
 * @param {object} options
 * @param {HTMLElement} options.content the layer's main node
 * @param {HTMLElement[]} [options.extras] nodes portaled before content (overlay)
 * @param {Element[]} [options.inside] extra nodes that count as "inside" (trigger)
 * @param {Function} options.onDismiss (reason: "escape"|"outside") => void
 * @param {boolean} [options.modal] trap focus, lock scroll, block layers below
 * @param {boolean} [options.escape] dismiss on Escape (default true)
 * @param {boolean} [options.outside] dismiss on outside pointerdown (default true)
 * @param {boolean} [options.focus] move focus into content (default = modal);
 *   modal layers also trap Tab inside
 * @param {(boolean|Element|Function|null)} [options.returnFocus] modal layers:
 *   where focus goes on close (qrp trapFocus's returnFocus; default true = the
 *   element focused before opening, false = leave it)
 * @param {object} [options.anchor] `{ reference, side, align, sideOffset, alignOffset }`
 *   (qrp anchored options; align defaults to "center", collisionPadding to 8)
 * @param {Node} [options.owner] where contexts resolve from (default: the first
 *   `inside` node — the trigger — or the anchor reference)
 * @param {Element} [options.container] portal target (default document.body)
 * @returns {{ close: Function, update: Function }} close() resolves once removed
 */
export const openLayer = (options) => {
	const content = options.content;
	const nodes = (options.extras || []).concat([content]);
	const container = options.container || document.body;
	const modal = Boolean(options.modal);
	const wantsFocus = options.focus === undefined ? modal : options.focus;
	const inside = options.inside || [];
	const reference = options.anchor ? options.anchor.reference : null;
	const owner = options.owner || inside.find((node) => node instanceof Node) || (reference instanceof Node ? reference : null);

	// qrp hands over the raw event; callers get "escape" | "outside". Escape is
	// consumed so a component's own Escape handling doesn't run as well.
	const onDismiss = (event) => {
		if(event.type === "keydown") {
			event.preventDefault();
			event.stopPropagation();
			options.onDismiss("escape");
		} else {
			options.onDismiss("outside");
		}
	};

	const pending = pendingCloses.get(content);

	if(pending) {
		pending();
	}

	setState(nodes, "open");

	if(modal) {
		lockScroll();
	}

	// Behaviors register their own cleanup with the current owner; build them in
	// a detached scope so an effect that opened the layer can't tear them down.
	const behaviors = untracked(() => scoped(() => {
		const removers = nodes.map((node) => portal(node, container, owner ? { owner } : {}));

		layerContents.add(content);

		return {
			removers,
			restore: modal ? hideOthers(nodes) : null,
			position: options.anchor ? anchored(reference, content, Object.assign({}, PLACEMENT_DEFAULTS, options.anchor)) : null,
			release: modal ? trapFocus(content, { returnFocus: options.returnFocus }) : (wantsFocus ? moveFocus(content) : null),
			undismiss: dismissable(content, onDismiss, {
				// Kept regions (the toasts) count as inside every layer: undoing a
				// save from a toast must not dismiss the dialog it came from.
				// Matched live, so a Toaster mounted later is covered too.
				inside: inside.concat([KEPT_REGIONS]),
				modal,
				escape: options.escape !== false,
				outside: options.outside !== false
			})
		};
	}));

	let closed = false;

	const close = () => {
		if(closed) {
			return Promise.resolve();
		}

		closed = true;
		behaviors.value.undismiss();
		layerContents.delete(content);

		if(modal) {
			// Un-inert first: focus is about to return to the trigger, which an
			// inert background would refuse.
			behaviors.value.restore();
			unlockScroll();
		}

		if(behaviors.value.release) {
			behaviors.value.release();
		}

		setState(nodes, "closed");

		// Each node leaves on its OWN animationend: the overlay's fade is shorter
		// than the content's exit, and waiting for both would let the finished
		// overlay snap back to visible for the difference (a flash).
		const removed = nodes.map(() => false);
		let finished = false;
		const removeNode = (index) => {
			if(!removed[index]) {
				removed[index] = true;
				behaviors.value.removers[index]();
			}
		};
		const finish = () => {
			if(finished) {
				return;
			}

			finished = true;
			nodes.forEach((_node, index) => removeNode(index));
			behaviors.dispose();

			if(pendingCloses.get(content) === finish) {
				pendingCloses.delete(content);
			}
		};

		pendingCloses.set(content, finish);

		return Promise.all(nodes.map((node, index) => animateOut(node).then(() => {
			if(!finished) {
				removeNode(index);
			}
		}))).then(finish);
	};

	return {
		close,
		update: () => {
			if(behaviors.value.position) {
				behaviors.value.position.update();
			}
		}
	};
};

/**
 * Drive a layer from reactive open state: opens when `open.get()` turns true,
 * closes when it turns false, and closes for good when the owner disposes.
 *
 * @param {{ get: Function, set: Function }} open a controllable()
 * @param {Function} build () => openLayer options (called on each open)
 * @param {Function} [onOpen] (handle) => void, after the layer is shown
 * @returns {{ current: Function }} current() → the live handle or null
 */
export const layerWhen = (open, build, onOpen) => {
	let handle = null;
	let opening = false;
	let wanted = false;

	const sync = () => {
		if(wanted && !handle) {
			// openLayer can re-enter this effect synchronously (portal → setOwner
			// → context readers re-run); the flag stops a second layer opening
			// before `handle` is assigned. A close requested meanwhile is applied
			// right after.
			opening = true;

			try {
				handle = openLayer(Object.assign({ onDismiss: () => open.set(false) }, build()));
			} finally {
				opening = false;
			}

			if(onOpen) {
				onOpen(handle);
			}

			if(!wanted) {
				sync();
			}
		} else if(!wanted && handle) {
			handle.close();
			handle = null;
		}
	};

	effect(() => {
		wanted = Boolean(open.get());

		if(!opening) {
			untracked(sync);
		}
	});

	onDispose(() => {
		wanted = false;

		if(handle) {
			handle.close();
			handle = null;
		}
	});

	return { current: () => handle };
};

/**
 * The open state every overlay root accepts: `open` (bool, `[state, key]`, or
 * thunk), `defaultOpen`, `onOpenChange`.
 *
 * @param {object} props
 * @returns {{ get: Function, set: Function }}
 */
export const openState = (props) => controllable(props.open, Boolean(props.defaultOpen), props.onOpenChange);
