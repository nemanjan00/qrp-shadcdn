/**
 * reui/sortable.js — Sortable, SortableItem, SortableItemHandle, SortableOverlay:
 * drag-to-reorder lists and grids.
 *
 *   Sortable({ value: [s, "items"], getItemValue: (item) => item.id, strategy: "vertical" },
 *     list(() => s.items, (item) => item.id, (item) =>
 *       SortableItem({ value: item.id }, SortableItemHandle(GripVerticalIcon()), item.title)));
 *
 * `value` (array, thunk, or `[state, "key"]`), `onValueChange(next)`,
 * `getItemValue(item) → id`, `onMove({ event, activeIndex, overIndex })` (you
 * apply the move), `onValueCommit(next, meta)` once per drop,
 * `strategy: "vertical" | "horizontal" | "grid"`, `onDragStart`,
 * `onDragEnd`, `onDragCancel`, `accessibility` (dnd-kit's announcements /
 * screenReaderInstructions). Handles take the pointer (past 10px) and the
 * keyboard (Space/Enter, arrows, Space/Enter or Escape). The root renders
 * dnd-kit's hidden instructions and live region right after itself, so it
 * returns a DocumentFragment.
 * Ported from ReUI (https://reui.io/docs/components/sortable, MIT, Keenthemes).
 */

import { el, state } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, controllable } from "../utils/index.js";
import {
	DndContext, createDnd, attachOverlay, arrayMove, overlayScope, inOverlay, keepFocus,
	sortableAttributes, followTransform, overlayCopy
} from "./sortable.core.js";

const ItemContext = createContext(null);
const OVERLAY_CLASS = "z-50";

/**
 * Sortable root.
 *
 * @param {object} props
 * @param {Array|Function} [props.value] items, thunk, or [state, key]
 * @param {Array} [props.bind] [state, key] two-way binding (same as a tuple value)
 * @param {Array} [props.defaultValue] initial items when uncontrolled
 * @param {Function} props.getItemValue (item) => unique id (matches SortableItem `value`)
 * @param {Function} [props.onValueChange] (items) => void
 * @param {Function} [props.onMove] ({ event, activeIndex, overIndex }) => void; replaces the built-in reorder
 * @param {Function} [props.onValueCommit] (items, { event, activeIndex, overIndex, previousValue }) => void
 * @param {("vertical"|"horizontal"|"grid")} [props.strategy]
 * @param {Function} [props.onDragStart] (event) => void
 * @param {Function} [props.onDragEnd] (event) => void
 * @param {Function} [props.onDragCancel] (event) => void
 * @param {object} [props.accessibility] `{ announcements, screenReaderInstructions }`
 * @param {string} [props.as] tag (default div)
 */
export const Sortable = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "bind", "defaultValue", "onValueChange", "getItemValue", "onMove", "onValueCommit", "strategy",
		"onDragStart", "onDragEnd", "onDragCancel", "accessibility", "modifiers", "as"]);
	const value = controllable(own.bind || own.value, own.defaultValue || [], own.onValueChange);
	const getId = (item) => String(own.getItemValue(item));
	const ids = () => (value.get() || []).map(getId);
	const overlays = new Map();
	const call = (fn, payload) => {
		if(fn) {
			fn(payload);
		}
	};

	const dnd = createDnd({
		containerOf: (id) => (ids().includes(id) ? "sortable" : undefined),
		itemsOf: () => ids(),
		accessibility: own.accessibility,
		onDragStart: (event) => call(own.onDragStart, event),
		onDragCancel: (event) => call(own.onDragCancel, event),
		onDragEnd: (event) => {
			call(own.onDragEnd, event);

			if(!event.over) {
				return;
			}

			const previous = value.get();
			const activeIndex = ids().indexOf(event.active.id);
			const overIndex = ids().indexOf(event.over.id);

			if(activeIndex === -1 || overIndex === -1 || activeIndex === overIndex) {
				return;
			}

			if(own.onMove) {
				own.onMove({ event, activeIndex, overIndex });

				return;
			}

			const next = arrayMove(previous, activeIndex, overIndex);

			keepFocus(() => value.set(next));

			if(own.onValueCommit) {
				own.onValueCommit(next, { event, activeIndex, overIndex, previousValue: previous });
			}
		}
	});

	dnd.overlays = overlays;

	const root = el(own.as || "div", Object.assign({
		"data-slot": "sortable",
		"data-dragging": () => String(dnd.activeId() !== null)
	}, rest, {
		class: () => cn(dnd.activeId() !== null && "cursor-grabbing!", own.class)
	}), ...children);

	DndContext.provide(root, dnd);
	attachOverlay(dnd, {
		className: () => cn("z-50", "cursor-grabbing"),
		render: (id) => (overlays.has(id) ? overlays.get(id)() : null)
	});

	const fragment = document.createDocumentFragment();

	fragment.append(root, ...dnd.accessibility());

	return fragment;
};

/**
 * One sortable entry; drag it by a SortableItemHandle inside.
 *
 * @param {object} props
 * @param {string} props.value the id `getItemValue` returns for this item
 * @param {boolean} [props.disabled]
 * @param {string} [props.as] tag (default div)
 */
export const SortableItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "disabled", "as"]);
	const id = String(own.value);
	const overlay = inOverlay();
	const local = state({ dnd: null });
	const dnd = () => local.dnd;
	const dragging = () => Boolean(local.dnd && local.dnd.isDragging(id));

	if(overlay) {
		return ItemContext.provide(el(own.as || "div", Object.assign({
			"data-slot": "sortable-item",
			"data-value": id,
			"data-dragging": "true"
		}, rest, { class: cn(own.class) }), ...children), { overlay: true, dragging: () => true, disabled: false });
	}

	const node = el(own.as || "div", Object.assign({
		"data-slot": "sortable-item",
		"data-value": id,
		"data-dragging": () => String(dragging()),
		"data-disabled": own.disabled === undefined ? null : String(own.disabled)
	}, sortableAttributes(dnd, id, own.disabled), rest, {
		class: () => cn(dragging() && "opacity-50 z-50", own.disabled && "opacity-50", own.class)
	}), ...children);

	DndContext.watch(node, (found) => {
		local.dnd = found;

		if(!found) {
			return;
		}

		found.register(id, node, own.disabled);

		if(found.overlays) {
			found.overlays.set(id, () => overlayCopy(node, cn(own.class, OVERLAY_CLASS), "sortable-item-handle"));
		}

		followTransform(node, found, id);
	});

	return ItemContext.provide(node, {
		overlay: false,
		id,
		dnd,
		dragging,
		disabled: own.disabled
	});
};

/**
 * The grip that starts a drag of the enclosing SortableItem.
 *
 * @param {object} [props]
 * @param {boolean} [props.cursor] grab/grabbing cursor (default true)
 * @param {string} [props.as] tag (default div)
 */
export const SortableItemHandle = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "cursor", "as"]);
	const cursor = own.cursor === undefined ? true : own.cursor;
	const local = state({ item: null });
	const dragging = () => Boolean(local.item && local.item.dragging());
	const node = el(own.as || "div", Object.assign({
		"data-slot": "sortable-item-handle",
		"data-dragging": () => String(dragging()),
		"data-disabled": () => {
			if(local.item && local.item.overlay) {
				return "false";
			}

			return local.item && local.item.disabled !== undefined ? String(local.item.disabled) : null;
		}
	}, rest, {
		class: () => cn(cursor && (dragging() ? "cursor-grabbing!" : "cursor-grab!"), own.class),
		onpointerdown: (event) => {
			const item = local.item;

			if(item && !item.overlay && item.dnd()) {
				item.dnd().listeners(() => item.id).onpointerdown(event);
			}
		},
		onkeydown: (event) => {
			const item = local.item;

			if(item && !item.overlay && item.dnd()) {
				item.dnd().registerActivator(item.id, node);
				item.dnd().listeners(() => item.id).onkeydown(event);
			}
		}
	}), ...children);

	ItemContext.watch(node, (item) => {
		local.item = item;
	});

	return node;
};

/**
 * Custom drag overlay content: `children` or `({ value }) => children`, drawn
 * in a fixed layer that follows the drag.
 */
export const SortableOverlay = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ["class"]);
	const render = children.length === 1 && typeof children[0] === "function" ? children[0] : null;
	const anchor = document.createElement("template");
	const attached = { done: false };

	DndContext.watch(anchor, (dnd) => {
		if(!dnd || attached.done) {
			return;
		}

		attached.done = true;
		attachOverlay(dnd, {
			className: () => cn("z-50", dnd.activeId() !== null && "cursor-grabbing", own.class),
			render: (id) => overlayScope(() => (render ? render({ value: id }) : children))
		});
	});

	return anchor;
};
