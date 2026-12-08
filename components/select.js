/**
 * components/select.js — Select: a styled single-choice listbox.
 *
 *   Select({ value: [settings, "fruit"], name: "fruit" },
 *     SelectTrigger({ class: "w-[180px]" }, SelectValue({ placeholder: "Select a fruit" })),
 *     SelectContent(
 *       SelectGroup(SelectLabel("Fruits"), SelectItem({ value: "apple" }, "Apple"), …)
 *     )
 *   )
 *
 * Value: `value` (string, `[state, "key"]` two-way, or a thunk), `defaultValue`,
 * `onValueChange(value)`. Open state like Popover. `name` (+ `required`) adds a
 * hidden native <select> so the value submits with a <form>; a Select inside a
 * <form> gets one without a name too, like Radix's.
 * https://ui.shadcn.com/docs/components/select
 */

import { el, effect, untracked, list } from "@nemanjan00/qrp";
import { part, parseArgs, pick, cn, controllable, watchTree, uid, read, animateOut } from "../utils/index.js";
import { popupRoot, placeContent } from "../utils/popup.js";
import { navigableItems, navTarget, typeahead, reveal } from "../utils/listbox.js";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "../icons/index.js";

const ITEM = "[data-slot=select-item]";
const SCROLL_STEP = 32;
const SCROLL_INTERVAL = 50;

const itemValue = (item) => item.getAttribute("data-value");
const itemText = (item) => item.querySelector("[data-qs-role=select-item-text]") || item;
const labelOf = (item) => item.getAttribute("data-text-value") || itemText(item).textContent.trim();

/** Show the selected option's text in SelectValue, or its placeholder. */
const renderValue = (valueNode, trigger, selected) => {
	if(trigger) {
		if(selected) {
			trigger.removeAttribute("data-placeholder");
		} else {
			trigger.setAttribute("data-placeholder", "");
		}
	}

	if(!valueNode) {
		return;
	}

	if(selected) {
		valueNode.replaceChildren(...[...itemText(selected).childNodes].map((node) => node.cloneNode(true)));
	} else {
		valueNode.replaceChildren(valueNode.getAttribute("data-placeholder-text") || "");
	}
};

/**
 * The hidden native <select> that carries the value into form submission
 * (Radix's BubbleSelect): one <option> per SelectItem, plus an empty one while
 * nothing is selected.
 *
 * @param {object} props Select props (`name`, `required`, `disabled`)
 * @param {object} value the Select's controllable value
 * @param {Element} [content] the SelectContent, whose items become the options
 * @returns {HTMLSelectElement}
 */
const bubbleSelect = (props, value, content) => {
	const native = el("select", {
		"aria-hidden": "true",
		tabindex: "-1",
		name: props.name || null,
		required: props.required ? true : null,
		disabled: props.disabled ? true : null,
		style: "position:absolute;border:0;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap"
	});

	const optionsFor = (current) => {
		const items = content ? [...content.querySelectorAll("[data-slot=select-item]")] : [];
		const options = items.map((item) => el("option", { value: itemValue(item), disabled: item.hasAttribute("data-disabled") ? true : null }, labelOf(item)));
		const known = items.some((item) => itemValue(item) === current);

		if(current === "") {
			return [el("option", { value: "" })].concat(options);
		}

		return known ? options : options.concat(el("option", { value: current }, current));
	};

	effect(() => {
		const raw = value.get();
		const current = raw === undefined || raw === null ? "" : String(raw);

		native.replaceChildren(...optionsFor(current));
		native.value = current;
	});

	return native;
};

/** The SelectContent among a Select's children (its items name the native options). */
const contentOf = (children) => children.find((child) => child instanceof Element && child.getAttribute("data-slot") === "select-content");

const setup = ({ content, triggers, open, props }) => {
	const value = props.qsValue;
	const trigger = triggers[0];
	const valueNode = trigger ? trigger.querySelector("[data-slot=select-value]") : null;
	const viewport = content.querySelector("[data-qs-role=select-viewport]") || content;
	const find = typeahead(labelOf);
	const findClosed = typeahead(labelOf);

	const items = () => navigableItems(content, ITEM);
	const allItems = () => [...content.querySelectorAll(ITEM)];
	const selectedItem = (current) => allItems().find((item) => itemValue(item) === current) || null;

	const sync = (current) => {
		allItems().forEach((item) => {
			const isSelected = itemValue(item) === current && current !== undefined && current !== null;

			// Radix: the checked option is aria-selected only while it has focus.
			item.setAttribute("aria-selected", String(isSelected && item === document.activeElement));
			item.setAttribute("data-state", isSelected ? "checked" : "unchecked");

			const indicator = item.querySelector("[data-qs-role=select-item-indicator]");

			if(indicator) {
				indicator.style.visibility = isSelected ? "" : "hidden";

				// Like Radix's ItemIndicator, the check is only mounted on the selected option.
				if(isSelected !== Boolean(indicator.firstElementChild)) {
					indicator.replaceChildren(...(isSelected ? [el("span", { "aria-hidden": "true" }, CheckIcon({ class: "pointer-events-none size-4" }))] : []));
				}
			}
		});

		renderValue(valueNode, trigger, selectedItem(current));
	};

	effect(() => {
		const current = value.get();

		untracked(() => sync(current));
	});

	// Items added later (a list() of options) pick up their state too.
	watchTree(content, () => sync(untracked(value.get)));

	const syncSelected = () => allItems().forEach((item) => {
		item.setAttribute("aria-selected", String(item.getAttribute("data-state") === "checked" && item === document.activeElement));
	});

	content.addEventListener("focusin", syncSelected);
	content.addEventListener("focusout", syncSelected);

	// SelectValue shows a copy of the selected option. Media inside an option
	// (an AvatarImage) settles after that copy was taken, so re-copy once its
	// own load/error handlers have run. This listener runs in the capture
	// phase, before the image's own; a microtask would run between the two
	// (the browser checks microtasks after each listener), so wait a task.
	const settle = () => setTimeout(() => sync(untracked(value.get)), 0);

	content.addEventListener("load", settle, true);
	content.addEventListener("error", settle, true);

	const choose = (item) => {
		value.set(itemValue(item));
		open.set(false);
	};

	content.addEventListener("click", (event) => {
		const item = event.target.closest(ITEM);

		if(item && items().includes(item)) {
			choose(item);
		}
	});

	content.addEventListener("pointermove", (event) => {
		const item = event.target.closest(ITEM);

		if(item && items().includes(item) && document.activeElement !== item) {
			item.focus({ preventScroll: true });
		}
	});

	content.addEventListener("pointerleave", () => {
		if(content.contains(document.activeElement)) {
			content.focus({ preventScroll: true });
		}
	});

	content.addEventListener("keydown", (event) => {
		const list = items();
		const current = list.includes(document.activeElement) ? document.activeElement : null;

		if((event.key === "Enter" || event.key === " ") && current) {
			event.preventDefault();
			choose(current);
			return;
		}

		if(event.key === "Tab") {
			event.preventDefault();
			return;
		}

		const target = navTarget(event, list, current) || find(event, list, current);

		if(target) {
			event.preventDefault();
			target.focus({ preventScroll: true });
			reveal(target);
		}
	});

	if(trigger) {
		trigger.addEventListener("keydown", (event) => {
			if(trigger.disabled) {
				return;
			}

			if(event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				open.set(true);
				return;
			}

			// Typing on the closed trigger selects the matching option (Radix).
			if(!open.get()) {
				const match = findClosed(event, items(), selectedItem(value.get()));

				if(match) {
					event.preventDefault();
					value.set(itemValue(match));
				}
			}
		});

		if(props.disabled) {
			trigger.disabled = true;
			trigger.setAttribute("data-disabled", "");
		}

		trigger.setAttribute("aria-controls", content.id);

		// Closing always hands focus back to the trigger (Radix), unless the user
		// already moved it somewhere else (an outside click on another control).
		let wasOpen = false;

		effect(() => {
			const isOpen = Boolean(open.get());

			if(wasOpen && !isOpen) {
				const active = document.activeElement;

				releaseAligned(content);

				if(!active || active === document.body || content.contains(active)) {
					trigger.focus({ preventScroll: true });
				}
			}

			wasOpen = isOpen;
		});
	}

	setupScrollButtons(content, viewport);
};

/** Show the scroll buttons only while there is more to scroll; hover scrolls. */
const setupScrollButtons = (content, viewport) => {
	const up = content.querySelector("[data-slot=select-scroll-up-button]");
	const down = content.querySelector("[data-slot=select-scroll-down-button]");

	// Radix: a scroll button that appears shrinks the viewport, so the
	// focused option is scrolled back into view.
	const toggle = (button, hide) => {
		if(button && button.hidden !== hide) {
			button.hidden = hide;

			if(!hide && content.contains(document.activeElement) && document.activeElement.matches(ITEM)) {
				reveal(document.activeElement);
			}
		}
	};

	const update = () => {
		toggle(up, viewport.scrollTop <= 0);
		toggle(down, Math.ceil(viewport.scrollTop + viewport.clientHeight) >= viewport.scrollHeight);
	};

	const scroller = (button, delta) => {
		if(!button) {
			return;
		}

		let timer = null;
		const stop = () => {
			clearInterval(timer);
			timer = null;
		};

		button.addEventListener("pointerenter", () => {
			stop();
			timer = setInterval(() => {
				viewport.scrollTop += delta;
				update();
			}, SCROLL_INTERVAL);
		});
		button.addEventListener("pointerleave", stop);
		button.addEventListener("pointerdown", (event) => event.preventDefault());
	};

	viewport.addEventListener("scroll", update);
	scroller(up, -SCROLL_STEP);
	scroller(down, SCROLL_STEP);
	update();

	return update;
};

// --- position: "item-aligned" (Radix's SelectItemAlignedPosition) ----------
//
// The list opens over the trigger with the selected option's text on top of
// the trigger's value text, in a fixed wrapper sized to the viewport.

const CONTENT_MARGIN = 10;
const ANCHOR_STYLES = ["position", "top", "left"];
const itemAligned = new WeakSet();
const alignedCleanups = new WeakMap();

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const px = (style, key) => parseInt(style[key], 10) || 0;

/**
 * popupRoot anchors every content with qrp's anchored(), which keeps writing
 * position/top/left and data-side/data-align (on scroll, resize and its
 * ResizeObserver). Item-aligned content sits in its own wrapper instead, so
 * undo those writes as they happen.
 * TODO(qrp-shadcdn): let utils/popup.js skip anchored() for such content.
 */
const unanchor = (content) => {
	const strip = () => {
		ANCHOR_STYLES.filter((key) => content.style[key]).forEach((key) => {
			content.style[key] = "";
		});
		["data-side", "data-align"].filter((name) => content.hasAttribute(name)).forEach((name) => content.removeAttribute(name));
	};
	const observer = typeof MutationObserver === "function" ? new MutationObserver(strip) : null;

	strip();

	if(observer) {
		observer.observe(content, { attributes: true, attributeFilter: ["style", "data-side", "data-align"] });
	}

	return () => observer && observer.disconnect();
};

/** Radix's item-aligned placement math (ltr), applied to `wrapper`. */
const placeAligned = ({ wrapper, content, trigger, valueNode, viewport, item }) => {
	const itemTextNode = itemText(item);
	const triggerRect = trigger.getBoundingClientRect();
	const contentRect = content.getBoundingClientRect();
	const valueRect = (valueNode || trigger).getBoundingClientRect();
	const textRect = itemTextNode.getBoundingClientRect();
	const left = valueRect.left - (textRect.left - contentRect.left);
	const minContentWidth = triggerRect.width + (triggerRect.left - left);
	const contentWidth = Math.max(minContentWidth, contentRect.width);
	const all = [...content.querySelectorAll(ITEM)];
	const availableHeight = window.innerHeight - CONTENT_MARGIN * 2;
	const contentStyle = getComputedStyle(content);
	const viewportStyle = getComputedStyle(viewport);
	const borderTop = px(contentStyle, "borderTopWidth");
	const paddingTop = px(contentStyle, "paddingTop");
	const borderBottom = px(contentStyle, "borderBottomWidth");
	const fullContentHeight = borderTop + paddingTop + viewport.scrollHeight + px(contentStyle, "paddingBottom") + borderBottom;
	const topEdgeToTriggerMiddle = triggerRect.top + triggerRect.height / 2 - CONTENT_MARGIN;
	const itemHalf = item.offsetHeight / 2;
	// offsetTop is relative to the viewport (position: relative).
	const contentTopToItemMiddle = borderTop + paddingTop + item.offsetTop + itemHalf;

	wrapper.style.minWidth = `${minContentWidth}px`;
	wrapper.style.left = `${clamp(left, CONTENT_MARGIN, Math.max(CONTENT_MARGIN, window.innerWidth - CONTENT_MARGIN - contentWidth))}px`;

	if(contentTopToItemMiddle <= topEdgeToTriggerMiddle) {
		const viewportOffsetBottom = content.clientHeight - viewport.offsetTop - viewport.offsetHeight;
		const below = Math.max(availableHeight - topEdgeToTriggerMiddle,
			itemHalf + (item === all[all.length - 1] ? px(viewportStyle, "paddingBottom") : 0) + viewportOffsetBottom + borderBottom);

		wrapper.style.bottom = "0px";
		wrapper.style.height = `${contentTopToItemMiddle + below}px`;
	} else {
		const above = Math.max(topEdgeToTriggerMiddle,
			borderTop + viewport.offsetTop + (item === all[0] ? px(viewportStyle, "paddingTop") : 0) + itemHalf);

		wrapper.style.top = "0px";
		wrapper.style.height = `${above + fullContentHeight - contentTopToItemMiddle}px`;
		viewport.scrollTop = contentTopToItemMiddle - topEdgeToTriggerMiddle + viewport.offsetTop;
	}

	wrapper.style.margin = `${CONTENT_MARGIN}px 0`;
	wrapper.style.minHeight = `${Math.min(item.offsetHeight * 5, fullContentHeight)}px`;
	wrapper.style.maxHeight = `${availableHeight}px`;
};

/**
 * Radix's viewport: once placed, scrolling a list that doesn't fill the
 * screen grows it instead (towards the free edge).
 */
const expandOnScroll = (wrapper, viewport) => {
	let ready = false;
	let previous = viewport.scrollTop;
	const frame = requestAnimationFrame(() => {
		ready = true;
		previous = viewport.scrollTop;
	});
	const onScroll = () => {
		const scrolledBy = Math.abs(previous - viewport.scrollTop);
		const availableHeight = window.innerHeight - CONTENT_MARGIN * 2;
		const height = Math.max(parseFloat(wrapper.style.minHeight) || 0, parseFloat(wrapper.style.height) || 0);

		if(ready && scrolledBy > 0 && height < availableHeight) {
			const next = height + scrolledBy;
			const clamped = Math.min(availableHeight, next);

			wrapper.style.height = `${clamped}px`;

			if(wrapper.style.bottom === "0px") {
				viewport.scrollTop = Math.max(0, next - clamped);
				wrapper.style.justifyContent = "flex-end";
			}

			// A taller viewport may have nothing left to scroll: let the
			// scroll buttons re-check (resizing alone fires no scroll event).
			viewport.dispatchEvent(new Event("scroll"));
		}

		previous = viewport.scrollTop;
	};

	viewport.addEventListener("scroll", onScroll);

	return () => {
		cancelAnimationFrame(frame);
		viewport.removeEventListener("scroll", onScroll);
	};
};

/** Move open item-aligned content into its fixed wrapper and place it. */
const alignToTrigger = (content, trigger, target) => {
	const viewport = content.querySelector("[data-qs-role=select-viewport]");
	const item = content.querySelector(`${ITEM}[data-state=checked]`) || target || content.querySelector(ITEM);
	const wrapper = el("div", { style: "display:flex;flex-direction:column;position:fixed" });
	const restore = unanchor(content);

	wrapper.style.zIndex = getComputedStyle(content).zIndex;
	content.replaceWith(wrapper);
	wrapper.append(content);
	content.style.boxSizing = "border-box";
	content.style.maxHeight = "100%";

	if(item && viewport && trigger) {
		placeAligned({ wrapper, content, trigger, valueNode: trigger.querySelector("[data-slot=select-value]"), viewport, item });
	}

	const stopExpanding = viewport ? expandOnScroll(wrapper, viewport) : () => {};

	alignedCleanups.set(content, () => {
		restore();
		stopExpanding();
		// The layer removes the content after its exit animation; the wrapper
		// goes with it.
		animateOut(content).then(() => queueMicrotask(() => wrapper.remove()));
	});
};

const releaseAligned = (content) => {
	const cleanup = alignedCleanups.get(content);

	if(cleanup) {
		alignedCleanups.delete(content);
		cleanup();
	}
};

const onOpen = ({ content, triggers }) => {
	const selected = content.querySelector(`${ITEM}[data-state=checked]`);
	const target = selected && navigableItems(content, ITEM).includes(selected) ? selected : navigableItems(content, ITEM)[0];

	if(itemAligned.has(content) && triggers[0]) {
		alignToTrigger(content, triggers[0], target);
	}

	if(target) {
		target.focus({ preventScroll: true });
		reveal(target);
	}

	const viewport = content.querySelector("[data-qs-role=select-viewport]");

	if(viewport) {
		viewport.dispatchEvent(new Event("scroll"));
	}
};

const SelectRoot = popupRoot("select", { role: "listbox", haspopup: "listbox", setup, onOpen });

/**
 * `Select(props, SelectTrigger(…), SelectContent(…))` — returns the trigger
 * (plus a hidden native select when `name` is given or it sits in a <form>).
 *
 * @param {object} [props]
 * @param {*} [props.value] string, `[state, "key"]`, or thunk
 * @param {Array} [props.bind] `[state, "key"]` — qrp's two-way binding convention
 * @param {string} [props.defaultValue]
 * @param {Function} [props.onValueChange] (value) => void
 * @param {string} [props.name] form field name
 * @param {boolean} [props.required]
 * @param {boolean} [props.disabled]
 */
export const Select = (...args) => {
	const { props, children } = parseArgs(args);
	const value = controllable(props.bind || props.value, props.defaultValue, props.onValueChange);
	const fragment = SelectRoot(Object.assign({}, props, { qsValue: value }), ...children);

	const content = contentOf(children);

	if(props.name) {
		fragment.append(bubbleSelect(props, value, content));

		return fragment;
	}

	// Like Radix, a Select inside a <form> carries its value in a native
	// select even without a `name` (autofill, form state); known once mounted.
	const trigger = [...fragment.childNodes].find((node) => node instanceof Element && node.getAttribute("data-slot") === "select-trigger");

	if(trigger) {
		// Built now so its effect belongs to this Select; placed only in a form.
		const native = bubbleSelect(props, value, content);

		queueMicrotask(() => {
			if(trigger.isConnected && trigger.closest("form")) {
				trigger.after(native);
			}
		});
	}

	return fragment;
};

const GroupPart = part("div", "select-group", "", { attrs: { role: "group" } });

/**
 * `SelectGroup(SelectLabel(…), …items)` — like Radix's, the group is always
 * labelled by its SelectLabel's id, which a SelectLabel child takes.
 */
export const SelectGroup = (...args) => {
	const group = GroupPart(...args);
	const label = [...group.children].find((child) => child.getAttribute("data-slot") === "select-label");

	if(!group.hasAttribute("aria-labelledby")) {
		const id = (label && label.id) || uid("select-label");

		if(label) {
			label.id = id;
		}

		group.setAttribute("aria-labelledby", id);
	}

	return group;
};

/**
 * `SelectValue({ placeholder })` — inside SelectTrigger; renders the selected
 * option's text.
 */
export const SelectValue = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["placeholder", "class"]);

	return el("span", Object.assign({ "data-slot": "select-value" }, rest, {
		class: cn("pointer-events-none", own.class),
		"data-placeholder-text": own.placeholder || ""
	}), ...children);
};

/**
 * `SelectTrigger({ size: "default" | "sm" }, SelectValue(…))`.
 */
/**
 * Name the trigger when nothing else does: no aria-label / aria-labelledby from
 * the caller and no <label for> pointing at it (checked once the trigger is in
 * the page) → it is labelled by its own value text, like a native select.
 * A trigger still detached then (inside closed Dialog / Popover content) can't
 * see its labels yet; one with an id is left alone, since a <label for> may
 * name it once it is shown.
 */
const nameByValue = (trigger) => queueMicrotask(() => {
	const labelled = trigger.hasAttribute("aria-label") || trigger.hasAttribute("aria-labelledby") ||
		(trigger.labels && trigger.labels.length > 0) || (Boolean(trigger.id) && !trigger.isConnected);
	const value = trigger.querySelector("[data-slot=select-value]");

	if(!labelled && value) {
		value.id = value.id || uid("select-value");
		trigger.setAttribute("aria-labelledby", value.id);
	}
});

export const SelectTrigger = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "size"]);

	const trigger = el("button", Object.assign({
		type: "button",
		role: "combobox",
		"aria-autocomplete": "none",
		"data-slot": "select-trigger",
		"data-qs-role": "select-trigger",
		"data-size": own.size || "default",
		"data-placeholder": ""
	}, rest, {
		class: cn("flex w-fit items-center justify-between gap-2 rounded-md border border-input bg-transparent px-3 py-2 text-sm whitespace-nowrap shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[placeholder]:text-muted-foreground data-[size=default]:h-9 data-[size=sm]:h-8 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground", own.class)
	}), ...children, ChevronDownIcon({ class: "size-4 opacity-50" }));

	nameByValue(trigger);

	return trigger;
};

export const SelectScrollUpButton = part("div", "select-scroll-up-button", "flex cursor-default items-center justify-center py-1", {
	attrs: { "aria-hidden": "true" }
});

export const SelectScrollDownButton = part("div", "select-scroll-down-button", "flex cursor-default items-center justify-center py-1", {
	attrs: { "aria-hidden": "true" }
});

/**
 * `SelectContent({ position = "popper", side, align = "center", sideOffset }, …items)`.
 * `"popper"` opens the list below (or above) the trigger, at least as wide as
 * it. `"item-aligned"` opens it over the trigger with the selected option
 * on top of the value, like Radix's (side/align/offsets don't apply).
 */
export const SelectContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "position", "side", "align", "sideOffset", "alignOffset", "avoidCollisions"]);

	// Radix's Viewport: no slot, styled inline; the classes are radix-vega's
	// (they only apply under data-position=popper, which is never set here).
	const viewport = el("div", {
		"data-qs-role": "select-viewport",
		role: "presentation",
		class: "data-[position=popper]:h-(--radix-select-trigger-height) data-[position=popper]:w-full data-[position=popper]:min-w-(--radix-select-trigger-width)",
		style: "position:relative;flex:1;overflow:hidden auto;scrollbar-width:none;padding:0.25rem;min-width:var(--qrp-anchor-width)",
		id: uid("select-viewport")
	}, ...children);

	const node = el("div", Object.assign({ "data-slot": "select-content", tabindex: "-1" }, rest, {
		class: cn(
			"relative z-50 flex max-h-(--qrp-available-height) min-w-[8rem] origin-(--qrp-transform-origin) flex-col overflow-x-hidden overflow-y-auto rounded-md border bg-popover text-popover-foreground shadow-md outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
			"data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
			own.class
		)
	}), SelectScrollUpButton(ChevronUpIcon({ class: "size-4" })), viewport, SelectScrollDownButton(ChevronDownIcon({ class: "size-4" })));

	if(own.position === "item-aligned") {
		itemAligned.add(node);
	}

	return placeContent(node, {
		side: own.side || "bottom",
		align: own.align || "center",
		sideOffset: own.sideOffset === undefined ? 0 : own.sideOffset,
		alignOffset: own.alignOffset,
		avoidCollisions: own.avoidCollisions
	});
};

export const SelectLabel = part("div", "select-label", "px-2 py-1.5 text-xs text-muted-foreground");

/**
 * `SelectItem({ value, disabled, textValue }, …children)` — `textValue` is the
 * label used for typeahead when the children aren't plain text.
 */
export const SelectItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "disabled", "textValue"]);
	const textId = uid("select-item-text");

	return el("div", Object.assign({
		role: "option",
		// Radix: a disabled option is not focusable at all.
		tabindex: own.disabled ? null : "-1",
		"data-slot": "select-item",
		"data-value": String(own.value),
		"data-text-value": own.textValue || null,
		"data-disabled": own.disabled ? "" : null,
		"aria-disabled": own.disabled ? "true" : null,
		"aria-selected": "false",
		"aria-labelledby": textId,
		"data-state": "unchecked"
	}, rest, {
		class: cn("relative flex w-full cursor-default items-center gap-2 rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2", own.class)
	}),
	// Radix's ItemIndicator wrapper and ItemText carry no slot.
	el("span", { "data-qs-role": "select-item-indicator", class: "pointer-events-none absolute right-2 flex size-4 items-center justify-center", style: "visibility:hidden" }),
	el("span", { "data-qs-role": "select-item-text", id: textId }, ...children));
};

export const SelectSeparator = part("div", "select-separator", "pointer-events-none -mx-1 my-1 h-px bg-border", {
	attrs: { "aria-hidden": "true" }
});

/**
 * qrp `forms` input factory: `registerInput("ui-select", selectInput)`, then a
 * field spec `{ type: "ui-select", options: { apple: "Apple" }, placeholder }`.
 * Returns the trigger (labelable), two-way bound to `settings[key]`.
 *
 * @param {object} settings reactive state
 * @param {string} key
 * @param {object} [field] `{ options: { value: label } | () => …, placeholder, class, disabled }`
 * @returns {HTMLElement}
 */
export const selectInput = (settings, key, field = {}) => {
	const options = () => Object.entries(read(field.options) || {});
	const fragment = Select({ bind: [settings, key], disabled: field.disabled },
		SelectTrigger({ class: field.class }, SelectValue({ placeholder: field.placeholder || "" })),
		SelectContent(list(options, ([value]) => value, ([value, label]) => SelectItem({ value }, label)))
	);

	return fragment.querySelector("[data-slot=select-trigger]");
};
