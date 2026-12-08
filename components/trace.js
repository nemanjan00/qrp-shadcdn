/**
 * components/trace.js — Trace: an agent's activity log, one line per step.
 *
 *   Trace(
 *     TraceLine(TraceIcon(SearchIcon()), TraceTitle("Searched the codebase"), TraceDescription("3 results")),
 *     TraceCollapsible({ defaultOpen: true },
 *       TraceCollapsibleTrigger(TraceLine(TraceIcon(PencilIcon()), TraceTitle("Edited csp.ts"))),
 *       TraceCollapsibleContent(CodeBlock(…))),
 *     TraceLine({ status: "running" }, TraceTitle("Removing the unused nonce")))
 *
 * `TraceLine({ status })` takes "running" (shimmering title), "error" or
 * "pending" — a value or a thunk. `TraceCollapsible` takes `open` (bool,
 * thunk, or `[state, "key"]`) / `defaultOpen` / `onOpenChange`; its open state
 * is qrp's `disclosure()`. The trigger is a button that appends a chevron,
 * the content an indented, bordered panel (hidden while closed).
 *
 * Port of shadcn/ui's Trace (radix-vega styles, as ReUI ships it). As with
 * Radix, folding a step resets the uncontrolled steps nested in it to their
 * `defaultOpen`.
 * https://ui.shadcn.com
 */

import { el, effect, untracked, onDispose } from "@nemanjan00/qrp";
import { parseArgs, pick, part, cn, uid, watchTree } from "../utils/index.js";
import { disclosed, bound, showPanel } from "../utils/roving.js";
import { ChevronRightIcon } from "../icons/index.js";

const ROLE = "data-qs-role";
const RESET = "qs-trace-reset";

export const Trace = part("div", "trace", "flex w-full min-w-0 flex-col gap-2 *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:rounded-md *:has-[>[data-slot=trace-line]]:text-left *:has-[>[data-slot=trace-line]]:outline-none *:has-[>[data-slot=trace-line]]:focus-visible:ring-3 *:has-[>[data-slot=trace-line]]:focus-visible:ring-ring/50");

/**
 * One step.
 *
 * @param {object} [props]
 * @param {("running"|"error"|"pending")|Function} [props.status] value or thunk
 */
export const TraceLine = part("span", "trace-line", (own) => cn("flex w-fit max-w-full min-w-0 items-center gap-2 text-sm text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer", own.class), {
	own: ["status"],
	data: (own) => ({ "data-status": own.status })
});

export const TraceIcon = part("span", "trace-icon", "flex size-4 shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [[data-slot=trace-title]~&]:-ml-1", {
	attrs: { "aria-hidden": "true" }
});

export const TraceTitle = part("span", "trace-title", "min-w-0 truncate motion-reduce:shimmer-none");

export const TraceDescription = part("span", "trace-description", "shrink-0 text-muted-foreground/70 tabular-nums");

const ownerOf = (node) => (node.parentElement ? node.parentElement.closest(`[${ROLE}="trace-collapsible"]`) : null);

/**
 * A step that expands into its details.
 *
 * @param {object} [props]
 * @param {boolean|Function|Array} [props.open] open state, thunk, or [state, key]
 * @param {Array} [props.bind] qrp two-way binding [state, key]
 * @param {boolean} [props.defaultOpen]
 * @param {Function} [props.onOpenChange] (open) => void
 * @param {boolean} [props.disabled]
 */
export const TraceCollapsible = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "open", "bind", "defaultOpen", "onOpenChange", "disabled"]);
	const open = disclosed(bound(own, "open"), own.defaultOpen, own.onOpenChange);

	const root = el("div", Object.assign({ "data-disabled": own.disabled ? true : null }, rest, {
		"data-slot": "trace-collapsible",
		[ROLE]: "trace-collapsible",
		class: cn("flex w-full min-w-0 flex-col", own.class)
	}), ...children);

	const mine = (role) => [...root.querySelectorAll(`[${ROLE}="${role}"]`)].filter((node) => ownerOf(node) === root);

	// Radix unmounts a closed panel, so a step nested in it comes back at its
	// defaultOpen. An uncontrolled step does the same here when an outer one
	// folds; a controlled one keeps the state its owner holds.
	if(own.open === undefined && own.bind === undefined) {
		root.addEventListener(RESET, (event) => {
			if(event.target === root) {
				open.set(Boolean(own.defaultOpen));
			}
		});
	}

	const sync = (isOpen) => {
		const stateName = isOpen ? "open" : "closed";
		const contents = mine("trace-collapsible-content");

		root.setAttribute("data-state", stateName);
		contents.forEach((content) => {
			content.id = content.id || uid("trace-collapsible-content");
			showPanel(content, isOpen, "--radix-collapsible-content-height");

			if(!isOpen && !content.hasAttribute("data-qs-mounted")) {
				content.querySelectorAll(`[${ROLE}="trace-collapsible"]`).forEach((nested) => {
					nested.dispatchEvent(new CustomEvent(RESET, { bubbles: false }));
				});
			}
		});

		mine("trace-collapsible-trigger").forEach((trigger) => {
			trigger.setAttribute("aria-expanded", String(isOpen));
			trigger.setAttribute("data-state", stateName);

			if(contents[0]) {
				trigger.setAttribute("aria-controls", contents[0].id);
			}

			if(own.disabled) {
				trigger.setAttribute("data-disabled", "");
				trigger.disabled = true;
			}
		});
	};

	root.addEventListener("click", (event) => {
		const trigger = event.target.closest(`[${ROLE}="trace-collapsible-trigger"]`);

		if(trigger && ownerOf(trigger) === root && !own.disabled) {
			open.set(!open.get());
		}
	});

	effect(() => {
		const isOpen = Boolean(open.get());

		untracked(() => sync(isOpen));
	});

	onDispose(watchTree(root, () => sync(Boolean(untracked(open.get)))));

	return root;
};

/** The step's line as a button; a chevron after it turns while open. */
export const TraceCollapsibleTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("button", Object.assign({ type: "button" }, rest, {
		"data-slot": "trace-collapsible-trigger",
		[ROLE]: "trace-collapsible-trigger",
		class: cn("group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-md text-left text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 has-[[data-status=error]]:text-destructive", own.class)
	}), ...children, TraceIcon({ class: "transition-transform group-aria-expanded/trace-collapsible-trigger:rotate-90" }, ChevronRightIcon()));
};

/**
 * The details under a step: hidden while closed. `class` styles the inner,
 * indented panel (as in shadcn). The panel always stays in the DOM here;
 * `forceMount` (or Base UI's `keepMounted`) also keeps the open state of the
 * steps nested in it when this one folds.
 */
export const TraceCollapsibleContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "keepMounted", "forceMount"]);

	return el("div", Object.assign({ hidden: true }, rest, {
		"data-qs-mounted": own.forceMount || own.keepMounted ? "" : null,
		"data-slot": "trace-collapsible-content",
		[ROLE]: "trace-collapsible-content",
		class: "min-w-0 overflow-hidden duration-200 [--radix-accordion-content-height:var(--radix-collapsible-content-height)] data-open:animate-accordion-down data-closed:animate-accordion-up"
	}), el("div", {
		"data-slot": "trace-collapsible-content-inner",
		class: cn("mt-2 mb-1 ml-[calc(--spacing(2)-1px)] min-w-0 border-l pr-1 pl-4 leading-relaxed wrap-break-word text-muted-foreground", own.class)
	}, ...children));
};
