/**
 * reui/autocomplete.js — Autocomplete: a text input with a filtered list of
 * suggestions (Base UI's Autocomplete, ReUI's styling). The value is the
 * input's text; picking a suggestion fills the input with it.
 *
 *   Autocomplete({ items, autoHighlight: true },
 *     AutocompleteInput({ placeholder: "Search items", showTrigger: true, showClear: true }),
 *     AutocompleteContent(
 *       AutocompleteEmpty("No items found."),
 *       AutocompleteList((item) => AutocompleteItem({ value: item.value }, item.value))
 *     )
 *   )
 *
 * Grouped items (`{ items: [...] }` objects) render through
 * `AutocompleteGroup({ items: group.items }, AutocompleteGroupLabel(…),
 * AutocompleteCollection((item) => …))` inside the list's render function.
 * The content may also be passed as a thunk (`() => cond && AutocompleteContent(…)`),
 * rebuilt whenever what it reads changes.
 * Ported from ReUI (https://reui.io/docs/components/autocomplete, MIT, Keenthemes).
 */

import { el, effect, state, untracked, list, onDispose } from "@nemanjan00/qrp";
import { parseArgs, pick, part, variants, cn, controllable, uid, read, fragmentOf } from "../utils/index.js";
import { openLayer, openState } from "../utils/layer.js";
import { XIcon, ChevronsUpDownIcon } from "../icons/index.js";

const ITEM = "[data-slot=autocomplete-item]";
const VISUALLY_HIDDEN = "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: -1px; position: absolute;";
const HIDDEN_INPUT_STYLE = "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: 0px; position: fixed; top: 0px; left: 0px;";
// Base UI's positioner CSS variables, fed from the ones qrp's `anchored` sets.
const POSITIONER_VARS = "--anchor-width: var(--qrp-anchor-width); --anchor-height: var(--qrp-anchor-height); --available-width: var(--qrp-available-width); --available-height: var(--qrp-available-height); --transform-origin: var(--qrp-transform-origin);";
const LIVE_REGION_MARKER = "\u2060";
const LIVE_REGION_RESET = 200;
const SKIP_TAGS = ["SCRIPT", "STYLE", "TEMPLATE", "LINK", "META", "NOSCRIPT"];

const itemValues = new WeakMap();
const renderers = new WeakMap();
const emptyChildren = new WeakMap();
const placements = new WeakMap();
const scrollResets = new WeakMap();

export const autocompleteInputVariants = variants(
	"outline-none flex w-full text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [[readonly]]:bg-muted/80 [[readonly]]:cursor-not-allowed border border-input focus-visible:border-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 rounded-md bg-transparent dark:bg-input/30 text-sm transition-colors focus-visible:ring-ring/50 focus-visible:ring-3 aria-invalid:ring-3",
	{
		variants: {
			size: {
				sm: "h-7 px-2 [&~[data-slot=autocomplete-clear]]:end-1.5 [&~[data-slot=autocomplete-trigger]]:end-1.5",
				default: "h-8 px-2.5 [&~[data-slot=autocomplete-clear]]:end-1.75 [&~[data-slot=autocomplete-trigger]]:end-1.75",
				lg: "h-9 px-2.5 [&~[data-slot=autocomplete-clear]]:end-2 [&~[data-slot=autocomplete-trigger]]:end-2"
			}
		},
		defaultVariants: {
			size: "default"
		}
	}
);

const isGroup = (item) => item !== null && typeof item === "object" && Array.isArray(item.items);

/** Base UI's label for an item: `itemToStringValue`, then `label`, then `value`. */
const stringify = (item, toString) => {
	if(item === null || item === undefined) {
		return "";
	}

	if(toString) {
		const out = toString(item);

		return out === null || out === undefined ? "" : String(out);
	}

	if(typeof item === "object") {
		if(item.label !== undefined && item.label !== null) {
			return String(item.label);
		}

		if("value" in item) {
			return String(item.value);
		}
	}

	return String(item);
};

// Base UI's default `contains`: an Intl.Collator match at "base" sensitivity
// (case and accents ignored).
const fold = (text) => String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();
const contains = (label, query) => fold(label).includes(fold(query));

const keyOf = (item, toString) => {
	if(isGroup(item)) {
		// Groups arrive rebuilt (filtered) on every query: key on the label and
		// members, so a changed membership renders a fresh group.
		return `group:${item.group || item.label || item.value || ""}:${item.items.map((child) => keyOf(child, toString)).join("|")}`;
	}

	if(item !== null && typeof item === "object") {
		return item.id !== undefined ? item.id : stringify(item, toString);
	}

	return item;
};

/**
 * A Base UI-shaped scroll area: the viewport holds the content directly, and
 * the vertical scrollbar exists only while the content overflows.
 * TODO(qrp-shadcdn): components/scroll-area.js is Radix-shaped (inner table
 * wrapper, always-mounted scrollbar); a Base UI variant belongs there.
 *
 * @param {object} props `{ class }`
 * @param {...*} children
 * @returns {HTMLElement}
 */
const scrollArea = (props, ...children) => {
	const viewport = el("div", {
		"data-slot": "scroll-area-viewport",
		tabindex: "-1",
		class: "size-full rounded-[inherit] transition-[color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 base-ui-disable-scrollbar",
		// Base UI hides the native scrollbar with an injected rule for this class.
		style: "overflow: scroll; scrollbar-width: none;"
	}, ...children);
	const thumb = el("div", { "data-orientation": "vertical", "data-slot": "scroll-area-thumb", class: "relative flex-1 rounded-full bg-border" });
	const bar = el("div", {
		"data-orientation": "vertical",
		"aria-hidden": "true",
		"data-slot": "scroll-area-scrollbar",
		class: "flex touch-none p-px transition-colors select-none data-horizontal:h-2.5 data-horizontal:flex-col data-horizontal:border-t data-horizontal:border-t-transparent data-vertical:h-full data-vertical:w-2.5 data-vertical:border-l data-vertical:border-l-transparent",
		style: "position: absolute; touch-action: none; user-select: none; top: 0px; bottom: 0px; inset-inline-end: 0px;"
	}, thumb);
	const root = el("div", { role: "presentation", "data-slot": "scroll-area", class: cn("relative", props.class), style: "position: relative;" }, viewport);
	const flags = ["data-has-overflow-y", "data-overflow-y-start", "data-overflow-y-end"];
	const mark = (node, on) => flags.forEach((flag, index) => {
		if(on[index]) {
			node.setAttribute(flag, "");
		} else {
			node.removeAttribute(flag);
		}
	});

	const update = () => {
		// Like Base UI: a hidden (0px) area isn't measured, so it keeps its
		// last overflow state until it shows again.
		if(viewport.scrollHeight === 0 && viewport.clientHeight === 0) {
			return;
		}

		const range = viewport.scrollHeight - viewport.clientHeight;
		const overflow = range > 0.5;
		const on = [overflow, overflow && viewport.scrollTop > 0, overflow && viewport.scrollTop < range - 0.5];

		[root, viewport, bar].forEach((node) => mark(node, on));
		viewport.setAttribute("tabindex", overflow ? "0" : "-1");

		if(!overflow) {
			bar.remove();
			return;
		}

		if(bar.parentNode !== root) {
			root.append(bar);
		}

		const track = bar.clientHeight || viewport.clientHeight;
		const size = Math.max(16, (viewport.clientHeight / viewport.scrollHeight) * track);
		const offset = range > 0 ? (viewport.scrollTop / range) * (track - size) : 0;

		thumb.style.height = `${size}px`;
		thumb.style.flex = "none";
		thumb.style.transform = `translate3d(0px, ${offset}px, 0px)`;
	};

	viewport.addEventListener("scroll", update, { passive: true });

	// A popup mounts its scroll area afresh on every open (Base UI): forget the
	// last state, then measure once laid out.
	scrollResets.set(root, () => {
		[root, viewport, bar].forEach((node) => mark(node, [false, false, false]));
		viewport.setAttribute("tabindex", "-1");
		bar.remove();
		requestAnimationFrame(update);
	});

	const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);

	if(observer) {
		observer.observe(viewport);
		[...viewport.children].forEach((child) => observer.observe(child));
	}

	onDispose(() => {
		if(observer) {
			observer.disconnect();
		}
	});

	return root;
};

/**
 * Floating UI's `markOthers`: while the popup is open, everything outside the
 * input and the popup is hidden from assistive tech. Returns the undo.
 */
const hideOthers = (keep) => {
	const marked = [];
	const walk = (parent) => [...parent.children].forEach((child) => {
		if(SKIP_TAGS.includes(child.tagName) || keep.includes(child)) {
			return;
		}

		if(keep.some((node) => child.contains(node))) {
			walk(child);
			return;
		}

		if(child.hasAttribute("aria-hidden") || child.hasAttribute("aria-live") || child.hasAttribute("inert")) {
			return;
		}

		child.setAttribute("aria-hidden", "true");
		marked.push(child);
	});

	walk(document.body);

	return () => marked.forEach((node) => node.removeAttribute("aria-hidden"));
};

/**
 * Base UI's live-region nudge: a region that appears with text already in it
 * gets a word joiner appended for 200ms, a text mutation that makes Safari
 * VoiceOver announce it. Returns the undo.
 */
const nudgeLiveRegion = (region) => {
	const walker = document.createTreeWalker(region, 4 /* NodeFilter.SHOW_TEXT */);
	const texts = [];

	while(walker.nextNode()) {
		if(walker.currentNode.nodeValue !== "") {
			texts.push(walker.currentNode);
		}
	}

	const last = texts[texts.length - 1];

	if(!last) {
		return () => {};
	}

	const original = last.data;
	const marked = `${original}${LIVE_REGION_MARKER}`;
	const reset = () => {
		clearTimeout(timer);

		if(last.nodeValue === marked) {
			last.nodeValue = original;
		}
	};
	const timer = setTimeout(reset, LIVE_REGION_RESET);

	last.nodeValue = marked;

	return reset;
};

const dismissButton = (onClick) => el("span", { role: "button", "aria-label": "Dismiss", style: VISUALLY_HIDDEN, onclick: onClick });

const setFlag = (node, name, on) => {
	if(on) {
		node.setAttribute(name, "");
	} else {
		node.removeAttribute(name);
	}
};

/**
 * `Autocomplete(props, AutocompleteInput(…), AutocompleteContent(…))` — renders
 * no element of its own: the input part stays in place, the content opens in a
 * portal below it.
 *
 * @param {object} [props]
 * @param {Array|Function} [props.items] suggestions (or `{ items }` groups) for the list's render function
 * @param {string|Function|Array} [props.value] the input text: value, thunk, or `[state, key]`
 * @param {string} [props.defaultValue]
 * @param {Function} [props.onValueChange] (text) => void, on typing and on picking
 * @param {Function} [props.itemToStringValue] (item) => text for object items
 * @param {Function|null} [props.filter] (item, query, toString) => boolean; `null` turns filtering off
 * @param {boolean} [props.autoHighlight] highlight the first match while typing
 * @param {boolean} [props.openOnInputClick] open when the input is clicked
 * @param {boolean} [props.disabled]
 * @param {string} [props.name] name of the hidden form input
 * @param {*} [props.open] / defaultOpen / onOpenChange — popup state
 */
export const Autocomplete = (...args) => {
	const { props, children } = parseArgs(args);
	const value = controllable(props.value, props.defaultValue === undefined ? "" : props.defaultValue, props.onValueChange);
	const open = openState(props);
	const toString = props.itemToStringValue || null;
	const disabled = Boolean(props.disabled);
	const text = () => {
		const current = value.get();

		return current === null || current === undefined ? "" : String(current);
	};

	const matches = (item, query) => {
		if(props.filter === null || query === "") {
			return true;
		}

		if(typeof props.filter === "function") {
			return props.filter(item, query, (target) => stringify(target, toString));
		}

		return contains(stringify(item, toString), query);
	};

	// The query filters leaf items; a group stays while any of its items match.
	const filtered = () => {
		const query = text().trim();
		const all = read(props.items) || [];

		return all.flatMap((item) => {
			if(isGroup(item)) {
				const kept = item.items.filter((child) => matches(child, query));

				return kept.length > 0 ? [Object.assign({}, item, { items: kept })] : [];
			}

			return matches(item, query) ? [item] : [];
		});
	};

	const statics = children.filter((child) => typeof child !== "function");
	const thunks = children.filter((child) => typeof child === "function");
	const fragment = fragmentOf(statics);
	const parts = [...fragment.children];
	const staticContent = parts.find((node) => node.getAttribute("data-slot") === "autocomplete-portal") || null;

	if(staticContent) {
		staticContent.remove();
	}

	const find = (selector) => parts.map((node) => (node.matches(selector) ? node : node.querySelector(selector))).find(Boolean) || null;
	const findAll = (selector) => parts.flatMap((node) => (node.matches(selector) ? [node] : [...node.querySelectorAll(selector)]));
	const input = find("[data-slot=autocomplete-input]");
	const inputId = input ? (input.id || uid("base-ui")) : uid("base-ui");

	if(input) {
		input.id = inputId;
	}

	const hiddenInput = el("input", {
		id: `${inputId}-hidden-input`,
		tabindex: "-1",
		"aria-hidden": "true",
		name: props.name,
		disabled,
		style: HIDDEN_INPUT_STYLE
	});

	const live = state({ content: null, active: null, pressed: false });

	// Highlight: the active option is a DOM node; the input points at it.
	const items = () => (live.content ? [...live.content.querySelectorAll(ITEM)].filter((node) => !node.hasAttribute("data-disabled")) : []);
	const paint = (target) => {
		items().concat(live.active && !items().includes(live.active) ? [live.active] : []).forEach((node) => setFlag(node, "data-highlighted", node === target));
		live.active = target || null;

		if(input) {
			if(target) {
				input.setAttribute("aria-activedescendant", target.id);
			} else {
				input.removeAttribute("aria-activedescendant");
			}
		}

		if(target && typeof target.scrollIntoView === "function") {
			target.scrollIntoView({ block: "nearest" });
		}
	};

	const focusInput = () => {
		if(input && document.activeElement !== input) {
			input.focus();
		}
	};

	const commit = (node) => {
		value.set(stringify(itemValues.get(node), toString));
		open.set(false);
		focusInput();
	};

	// Content parts are filled once they are known: lists render the filtered
	// items, Empty shows its children while nothing matches.
	const bindValue = (node) => effect(() => {
		node.textContent = text();
	});

	const attach = (portalNode) => {
		[...portalNode.querySelectorAll("[data-slot=autocomplete-value]")].forEach(bindValue);

		const fill = (node) => {
			const render = renderers.get(node);

			if(render) {
				node.append(fragmentOf([list(filtered, (item) => keyOf(item, toString), render)]));
			}
		};

		[...portalNode.querySelectorAll("[data-slot=autocomplete-list]")].forEach(fill);
		[...portalNode.querySelectorAll("[data-slot=autocomplete-empty]")].forEach((node) => {
			const kids = emptyChildren.get(node) || [];

			node.append(fragmentOf([() => (filtered().length === 0 ? kids : null)]));
		});

		const list0 = portalNode.querySelector("[data-slot=autocomplete-list]");

		portalNode.addEventListener("pointerdown", (event) => {
			// Keep focus in the input while picking.
			if(!event.target.closest("[data-slot=scroll-area-scrollbar]")) {
				event.preventDefault();
			}
		});

		portalNode.addEventListener("click", (event) => {
			const node = event.target.closest(ITEM);

			if(node && !node.hasAttribute("data-disabled")) {
				commit(node);
			}
		});

		portalNode.addEventListener("pointermove", (event) => {
			const node = event.target.closest(ITEM);

			if(node && node !== live.active && !node.hasAttribute("data-disabled")) {
				paint(node);
			}
		});

		return list0;
	};

	const contents = new WeakMap();
	const adopt = (node) => {
		if(node && !contents.has(node)) {
			contents.set(node, attach(node));
		}

		return node || null;
	};

	if(staticContent) {
		live.content = adopt(staticContent);
	}

	thunks.forEach((thunk) => {
		effect(() => {
			const out = thunk();
			const node = out instanceof Element && out.getAttribute("data-slot") === "autocomplete-portal" ? out : null;

			untracked(() => {
				live.content = adopt(node);
			});
		});
	});

	// After the list re-renders: drop a highlight that left, or (autoHighlight)
	// move it to the first match.
	const rehighlight = (fresh) => {
		const available = items();

		if(fresh && props.autoHighlight && open.get() && text().trim() !== "") {
			paint(available[0] || null);
			return;
		}

		if(live.active && !available.includes(live.active)) {
			paint(null);
		}
	};

	let lastQuery = text();

	effect(() => {
		const query = text();

		// Read only to subscribe: a new result set or new content re-runs this.
		void [filtered(), live.content];

		untracked(() => {
			const changed = query !== lastQuery;

			lastQuery = query;
			queueMicrotask(() => rehighlight(changed));
		});
	});

	// Input text and form value.
	effect(() => {
		const current = text();

		untracked(() => {
			if(input) {
				if(input.value !== current) {
					input.value = current;
				}

			}

			hiddenInput.value = current;
		});
	});

	findAll("[data-slot=autocomplete-value]").forEach(bindValue);

	// Clear buttons exist only while there is text to clear.
	const clears = findAll("[data-slot=autocomplete-clear]");

	clears.forEach((button) => {
		const anchor = document.createComment("autocomplete-clear");

		button.replaceWith(anchor);
		effect(() => {
			const show = text() !== "";

			untracked(() => {
				if(show && !button.isConnected && anchor.parentNode) {
					anchor.after(button);
				} else if(!show) {
					button.remove();
				}
			});
		});
		button.addEventListener("click", () => {
			value.set("");
			open.set(false);
			focusInput();
		});
	});

	const triggers = findAll("[data-slot=autocomplete-trigger]");

	triggers.forEach((button) => {
		button.addEventListener("click", () => {
			if(disabled) {
				return;
			}

			live.pressed = true;
			paint(null);
			open.set(!open.get());
			focusInput();
		});
	});

	const step = (delta) => {
		const available = items();
		const index = available.indexOf(live.active);

		if(available.length === 0) {
			return null;
		}

		if(index === -1) {
			return delta > 0 ? available[0] : available[available.length - 1];
		}

		const next = index + delta;

		if(next < 0 || next >= available.length) {
			// Without autoHighlight the highlight escapes back to the input once.
			if(!props.autoHighlight) {
				return null;
			}

			return available[(next + available.length) % available.length];
		}

		return available[next];
	};

	if(input) {
		input.addEventListener("input", () => {
			const next = input.value;

			value.set(next);

			if(next.trim() === "") {
				open.set(false);
			} else if(!open.get()) {
				live.pressed = true;
				open.set(true);
			}

			if(!props.autoHighlight) {
				paint(null);
			}
		});

		input.addEventListener("keydown", (event) => {
			if(disabled || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) {
				return;
			}

			if(event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();

				if(!open.get()) {
					live.pressed = true;
					open.set(true);

					if(props.autoHighlight) {
						paint(items()[0] || null);
					}

					return;
				}

				paint(step(event.key === "ArrowDown" ? 1 : -1));
				return;
			}

			if(event.key === "Enter" && open.get()) {
				if(live.active && items().includes(live.active)) {
					event.preventDefault();
					commit(live.active);
				} else {
					open.set(false);
				}

				return;
			}

			if(event.key === "Escape" && !open.get() && text() !== "") {
				event.preventDefault();
				value.set("");
			}
		});

		input.addEventListener("click", () => {
			if(props.openOnInputClick && !disabled && !open.get()) {
				open.set(true);
			}
		});

		input.addEventListener("focusout", (event) => {
			const next = event.relatedTarget;

			if(!next || !(live.content && live.content.contains(next)) && !parts.some((node) => node.contains(next))) {
				open.set(false);
			}
		});
	}

	if(disabled) {
		[input, hiddenInput].concat(triggers).filter(Boolean).forEach((node) => {
			node.disabled = true;
			node.setAttribute("data-disabled", "");
		});
		hiddenInput.removeAttribute("data-disabled");
	}

	// Popup state on the input and the trigger.
	effect(() => {
		const isOpen = Boolean(open.get()) && Boolean(live.content);
		const listNode = live.content ? contents.get(live.content) : null;
		const listId = listNode ? listNode.id : null;

		untracked(() => {
			[input].concat(triggers).filter(Boolean).forEach((node) => {
				node.setAttribute("aria-expanded", String(isOpen));

				if(isOpen && listId) {
					node.setAttribute("aria-controls", listId);
				} else {
					node.removeAttribute("aria-controls");
				}

				setFlag(node, "data-popup-open", isOpen);
				setFlag(node, "data-pressed", isOpen);

				if(isOpen) {
					node.setAttribute("data-popup-side", "bottom");
				} else {
					node.removeAttribute("data-popup-side");
				}
			});

			clears.forEach((node) => setFlag(node, "data-popup-open", isOpen));
		});
	});

	// The layer: the portal node goes to <body>, the positioner is the layer.
	let layer = null;

	const show = (portalNode) => {
		const positioner = portalNode.querySelector("[data-slot=autocomplete-positioner]");
		const wrapper = positioner.firstElementChild;
		const placement = placements.get(portalNode) || {};
		const before = dismissButton(() => open.set(false));
		const after = dismissButton(() => open.set(false));

		positioner.remove();
		document.body.append(portalNode);

		const handle = openLayer({
			content: positioner,
			container: portalNode,
			inside: parts,
			owner: input || parts[0],
			modal: false,
			focus: false,
			onDismiss: () => open.set(false),
			anchor: input ? Object.assign({ reference: input }, placement) : null
		});

		const popup = positioner.querySelector("[data-slot=autocomplete-popup]");

		[positioner, popup].forEach((node) => node.setAttribute("data-open", ""));
		wrapper.append(after);

		if(input && input.parentNode) {
			input.before(before);
		}

		[...portalNode.querySelectorAll("[data-slot=scroll-area]")].forEach((node) => (scrollResets.get(node) || (() => {}))());

		const restore = hideOthers([input, portalNode, before].filter(Boolean));
		const unnudge = [...popup.querySelectorAll("[role=status]")].map(nudgeLiveRegion);

		return {
			node: portalNode,
			close: () => {
				restore();
				unnudge.forEach((undo) => undo());
				before.remove();
				after.remove();
				[positioner, popup].forEach((node) => node.removeAttribute("data-open"));
				handle.close().then(() => {
					portalNode.remove();
					portalNode.append(positioner);
				});
			}
		};
	};

	const syncLayer = (want) => {
		if(layer && layer.node !== want) {
			layer.close();
			layer = null;
		}

		if(want && !layer) {
			layer = show(want);
			rehighlight(false);
		}

		if(!want) {
			live.pressed = false;
			paint(null);
		}
	};

	effect(() => {
		const want = open.get() && !disabled ? live.content : null;

		untracked(() => syncLayer(want));
	});

	onDispose(() => {
		if(layer) {
			layer.close();
			layer = null;
		}
	});

	fragment.append(hiddenInput);

	return fragment;
};

/** `AutocompleteValue()` — the current input text. */
export const AutocompleteValue = part("span", "autocomplete-value", "");

/** The chevron button that toggles the list. */
export const AutocompleteTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("button", Object.assign({ type: "button", tabindex: "-1", "aria-haspopup": "listbox", "aria-expanded": "false", "data-slot": "autocomplete-trigger" }, rest, {
		class: cn("focus:ring-ring ring-offset-background absolute top-1/2 -translate-y-1/2 cursor-pointer focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:pointer-events-none has-[+[data-slot=autocomplete-clear]]:hidden data-disabled:pointer-events-none", own.class)
	}), ...(children.length ? children : [ChevronsUpDownIcon({ class: "size-4 opacity-70" })]));
};

/** The × button that empties the input; shown only while there is text. */
export const AutocompleteClear = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("button", Object.assign({ type: "button", tabindex: "-1", "data-slot": "autocomplete-clear", "data-visible": "" }, rest, {
		class: cn("ring-offset-background focus:ring-ring absolute top-1/2 -translate-y-1/2 cursor-pointer opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:pointer-events-none data-disabled:pointer-events-none", own.class)
	}), ...(children.length ? children : [XIcon({ class: "size-4" })]));
};

/**
 * `AutocompleteInput({ size, showTrigger, showClear, placeholder, … })` — the
 * text field, wrapped with its optional trigger and clear buttons.
 *
 * @param {object} [props]
 * @param {("sm"|"default"|"lg")} [props.size]
 * @param {boolean} [props.showTrigger] chevron button that toggles the list
 * @param {boolean} [props.showClear] × button while there is text
 */
export const AutocompleteInput = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "size", "showClear", "showTrigger"]);
	const size = own.size || "default";

	const input = el("input", Object.assign({
		autocomplete: "off",
		autocapitalize: "none",
		role: "combobox",
		"aria-expanded": "false",
		"aria-haspopup": "listbox",
		"aria-autocomplete": "list"
	}, rest, {
		"data-slot": "autocomplete-input",
		"data-size": size,
		class: cn(autocompleteInputVariants({ size }), own.class)
	}));

	// el() would set these as properties ("false" is truthy for spellcheck).
	input.setAttribute("spellcheck", "false");
	input.setAttribute("autocorrect", "off");

	return el("div", { class: "relative w-full" },
		input,
		own.showTrigger ? AutocompleteTrigger() : null,
		own.showClear ? AutocompleteClear() : null);
};

/** `AutocompleteStatus(…)` — a polite live region for loading / result counts. */
export const AutocompleteStatus = part("div", "autocomplete-status", "text-muted-foreground px-2 py-1.5 text-sm empty:m-0 empty:p-0", {
	attrs: { role: "status", "aria-live": "polite", "aria-atomic": "true" }
});

/** The node portaled to <body> while open. */
export const AutocompletePortal = part("div", "autocomplete-portal", "");

/** An optional backdrop behind the popup. */
export const AutocompleteBackdrop = part("div", "autocomplete-backdrop", "", { attrs: { role: "presentation" } });

/** Positions the popup against the input. */
export const AutocompletePositioner = part("div", "autocomplete-positioner", "z-50 outline-none", { attrs: { role: "presentation" } });

/**
 * `AutocompleteContent({ side = "bottom", align = "start", sideOffset = 4 }, …)`
 * — the popup.
 *
 * @param {object} [props]
 * @param {("top"|"bottom"|"left"|"right")} [props.side]
 * @param {("start"|"center"|"end")} [props.align]
 * @param {number} [props.sideOffset]
 * @param {number} [props.alignOffset]
 * @param {boolean} [props.showBackdrop]
 */
export const AutocompleteContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "side", "align", "sideOffset", "alignOffset", "anchor", "showBackdrop"]);
	const side = own.side || "bottom";
	const align = own.align || "start";

	const popup = el("div", Object.assign({ tabindex: "-1", role: "presentation" }, rest, {
		"data-side": side,
		"data-align": align,
		"data-slot": "autocomplete-popup",
		class: cn("bg-popover text-popover-foreground rounded-md shadow-md ring-foreground/10 flex max-h-[min(var(--available-height),24rem)] w-(--anchor-width) max-w-(--available-width) origin-(--transform-origin) scroll-pt-2 scroll-pb-2 flex-col overscroll-contain py-0.5 ring-1 transition-[scale,opacity] has-data-starting-style:scale-98 has-data-starting-style:opacity-0 has-data-[side=none]:scale-100 has-data-[side=none]:transition-none", own.class)
	}), ...children);

	const positioner = AutocompletePositioner({ "data-side": side, "data-align": align, style: POSITIONER_VARS },
		el("div", { class: "relative flex max-h-full" }, popup));

	const node = AutocompletePortal({ id: uid("base-ui-portal") },
		own.showBackdrop ? AutocompleteBackdrop() : null,
		positioner);

	placements.set(node, {
		side,
		align,
		sideOffset: own.sideOffset === undefined ? 4 : own.sideOffset,
		alignOffset: own.alignOffset || 0
	});

	return node;
};

/**
 * `AutocompleteList(render)` renders `render(item)` for each matching item of
 * the root's `items`; `AutocompleteList(…items)` takes the options directly.
 *
 * @param {object} [props]
 * @param {string} [props.scrollAreaClassName] classes for the scroll area around the list
 */
export const AutocompleteList = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "scrollAreaClassName", "scrollFade", "scrollbarGutter"]);
	const render = children.length === 1 && typeof children[0] === "function" && children[0].length > 0 ? children[0] : null;

	const node = el("div", Object.assign({ role: "listbox", tabindex: "-1", id: uid("base-ui-list") }, rest, {
		"data-slot": "autocomplete-list",
		class: cn("not-empty:px-1 not-empty:py-1 not-empty:scroll-py-1 in-data-has-overflow-y:me-3", own.class)
	}), ...(render ? [] : children));

	if(render) {
		renderers.set(node, render);
	}

	// Out of the layout while the list renders nothing (`:empty`).
	return scrollArea({
		class: cn("size-full min-h-0 has-[[data-slot=autocomplete-list]:empty]:hidden **:data-[slot=scroll-area-viewport]:h-full **:data-[slot=scroll-area-viewport]:overscroll-contain", own.scrollAreaClassName)
	}, node);
};

/** `AutocompleteCollection(render)` — inside an AutocompleteGroup with `items`. */
export const AutocompleteCollection = (...args) => {
	const { children } = parseArgs(args);
	const render = children.find((child) => typeof child === "function");
	const node = el("div", { "data-slot": "autocomplete-collection", class: "contents" });

	if(render) {
		renderers.set(node, render);
	}

	return node;
};

/** A row of items in a grid layout. */
export const AutocompleteRow = part("div", "autocomplete-row", "flex items-center gap-2", { attrs: { role: "row" } });

/**
 * `AutocompleteItem({ value, disabled }, …children)` — `value` is what fills
 * the input when picked (a string, or an object with `itemToStringValue`).
 */
export const AutocompleteItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "disabled"]);

	const node = el("div", Object.assign({ role: "option", id: uid("base-ui-option") }, rest, {
		"data-slot": "autocomplete-item",
		"data-disabled": own.disabled ? "" : null,
		"aria-disabled": own.disabled ? "true" : null,
		class: cn(
			"text-foreground data-highlighted:text-foreground data-highlighted:before:bg-accent gap-1.5",
			"rounded-sm",
			"data-highlighted:before:rounded-sm",
			"px-1.5 py-1 text-sm [&_svg:not([class*='size-'])]:size-4 relative flex cursor-default items-center outline-hidden transition-colors select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:relative data-highlighted:z-0 data-highlighted:before:absolute data-highlighted:before:inset-x-0 data-highlighted:before:inset-y-0 data-highlighted:before:z-[-1] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([role=img]):not([class*=text-])]:opacity-60",
			own.class
		)
	}), ...children);

	itemValues.set(node, own.value !== undefined ? own.value : node.textContent.trim());

	return node;
};

/**
 * `AutocompleteGroup({ items }, AutocompleteGroupLabel(…), AutocompleteCollection(render))`
 * — `items` are the group's (already filtered) items.
 */
export const AutocompleteGroup = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "items"]);
	const node = el("div", Object.assign({ role: "group" }, rest, { "data-slot": "autocomplete-group", class: cn(own.class) }), ...children);

	[...node.querySelectorAll("[data-slot=autocomplete-collection]")].forEach((collectionNode) => {
		const render = renderers.get(collectionNode);

		if(render) {
			collectionNode.replaceWith(...fragmentOf([list(() => read(own.items) || [], (item) => keyOf(item, null), render)]).childNodes);
		}
	});

	const label = node.querySelector("[data-slot=autocomplete-group-label]");

	if(label) {
		label.id = label.id || uid("base-ui-group-label");
		node.setAttribute("aria-labelledby", label.id);
	}

	return node;
};

export const AutocompleteGroupLabel = part("div", "autocomplete-group-label", "text-muted-foreground px-1.5 py-1 text-xs font-medium", {
	attrs: { "aria-hidden": "true" }
});

/** `AutocompleteEmpty(…)` — shown while no item matches. */
export const AutocompleteEmpty = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	const node = el("div", Object.assign({ role: "status", "aria-live": "polite", "aria-atomic": "true" }, rest, {
		"data-slot": "autocomplete-empty",
		class: cn("text-muted-foreground px-2 py-1.5 text-sm text-center empty:m-0 empty:p-0", own.class)
	}));

	emptyChildren.set(node, [...fragmentOf(children).childNodes]);

	return node;
};

/** An arrow pointing at the input. */
export const AutocompleteArrow = part("div", "autocomplete-arrow", "", { attrs: { "aria-hidden": "true" } });

export const AutocompleteSeparator = part("div", "autocomplete-separator", "bg-border my-1.5 h-px", { attrs: { role: "separator", "aria-orientation": "horizontal" } });
