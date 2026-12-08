/**
 * reui/kanban.js — Kanban, KanbanBoard, KanbanColumn, KanbanColumnHandle,
 * KanbanColumnContent, KanbanItem, KanbanItemHandle, KanbanOverlay: a board of
 * sortable columns whose items move within and between columns.
 *
 *   Kanban({ value: [s, "columns"], getItemValue: (task) => task.id },
 *     KanbanBoard(list(() => Object.keys(s.columns), (key) => key, (key) =>
 *       KanbanColumn({ value: key },
 *         KanbanColumnHandle(GripVerticalIcon()),
 *         KanbanColumnContent({ value: key }, list(() => s.columns[key], (task) => task.id, (task) =>
 *           KanbanItem({ value: task.id }, KanbanItemHandle(task.title))))))),
 *     KanbanOverlay({ class: "rounded-md border-2 border-dashed" }));
 *
 * `value` is `{ [column]: items[] }` (object, thunk, or `[state, "key"]`);
 * `onValueChange(next)` sees every live-preview move while dragging,
 * `onValueCommit(next, meta)` fires once per drop (meta.kind "item" |
 * "column", origin/target containers and indexes, previousValue), `onMove`
 * takes over item moves, `restoreOnCancel` undoes the preview on Escape.
 * Column handles and item handles take the pointer and the keyboard. The root
 * renders dnd-kit's hidden instructions and live region after itself, so it
 * returns a DocumentFragment.
 * Ported from ReUI (https://reui.io/docs/components/kanban, MIT, Keenthemes).
 */

import { el, state, effect } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, cn, controllable } from "../utils/index.js";
import {
	DndContext, createDnd, attachOverlay, arrayMove, overlayScope, inOverlay, keepFocus,
	closestCenter, pointerWithin, rectIntersection, getFirstCollision, sortableAttributes, followTransform
} from "./sortable.core.js";

const BOARD = "\u0000kanban-board";

const KanbanContext = createContext(null);
const ColumnContext = createContext(null);
const ItemContext = createContext(null);

/**
 * Kanban root.
 *
 * @param {object} props
 * @param {object|Function|Array} [props.value] `{ [column]: items[] }`, thunk, or [state, key]
 * @param {Array} [props.bind] [state, key] two-way binding (same as a tuple value)
 * @param {object} [props.defaultValue] initial columns when uncontrolled
 * @param {Function} props.getItemValue (item) => unique id (matches KanbanItem `value`)
 * @param {Function} [props.onValueChange] (columns) => void
 * @param {Function} [props.onMove] ({ event, activeContainer, activeIndex, overContainer, overIndex }) => void
 * @param {Function} [props.onValueCommit] (columns, meta) => void, once per drop
 * @param {boolean} [props.restoreOnCancel] Escape puts the board back as it was
 * @param {Function} [props.onDragStart] (event) => void
 * @param {Function} [props.onDragEnd] (event) => void
 * @param {Function} [props.onDragCancel] (event) => void
 * @param {object} [props.accessibility] `{ announcements, screenReaderInstructions }`
 * @param {string} [props.as] tag (default div)
 */
export const Kanban = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "bind", "defaultValue", "onValueChange", "getItemValue", "onMove", "onValueCommit", "restoreOnCancel",
		"onDragStart", "onDragEnd", "onDragCancel", "accessibility", "modifiers", "as"]);
	const value = controllable(own.bind || own.value, own.defaultValue || {}, own.onValueChange);
	const columns = () => value.get() || {};
	const setColumns = (next) => keepFocus(() => value.set(next));
	const getId = (item) => String(own.getItemValue(item));
	const columnIds = () => Object.keys(columns());
	const isColumn = (id) => id !== null && columnIds().includes(id);
	const findContainer = (id) => (isColumn(id)
		? id
		: columnIds().find((key) => columns()[key].some((item) => getId(item) === id)));
	const indexIn = (key, id) => (key === undefined ? -1 : columns()[key].findIndex((item) => getId(item) === id));
	const origin = { value: null, container: undefined, index: -1 };
	let root = null;
	const last = { overId: null };
	const call = (fn, payload) => {
		if(fn) {
			fn(payload);
		}
	};

	// The droppable under the pointer (columns resolve to their closest item);
	// column drags pick the closest column. Between droppables, hold the last.
	const collisionDetection = (detectArgs) => {
		if(isColumn(detectArgs.active.id)) {
			return closestCenter(Object.assign({}, detectArgs, {
				droppableContainers: detectArgs.droppableContainers.filter((container) => isColumn(container.id))
			}));
		}

		if(!detectArgs.pointerCoordinates) {
			return rectIntersection(detectArgs);
		}

		const first = getFirstCollision(pointerWithin(detectArgs));

		if(first !== null) {
			const itemIds = isColumn(first) ? columns()[first].map(getId) : [];
			const closest = itemIds.length
				? getFirstCollision(closestCenter(Object.assign({}, detectArgs, {
					droppableContainers: detectArgs.droppableContainers.filter((container) => itemIds.includes(container.id))
				})))
				: null;
			const overId = closest === null ? first : closest;

			last.overId = overId;

			return [{ id: overId }];
		}

		return last.overId !== null ? [{ id: last.overId }] : rectIntersection(detectArgs);
	};

	const commit = (finalValue, event, kind) => {
		if(!own.onValueCommit || !origin.value) {
			return;
		}

		const id = event.active.id;

		if(kind === "column") {
			const overIndex = Object.keys(finalValue).indexOf(id);

			if(overIndex === -1 || overIndex === origin.index) {
				return;
			}

			own.onValueCommit(finalValue, {
				kind: "column",
				event,
				activeContainer: id,
				activeIndex: origin.index,
				overContainer: String(event.over ? event.over.id : id),
				overIndex,
				previousValue: origin.value
			});

			return;
		}

		const overContainer = Object.keys(finalValue).find((key) => finalValue[key].some((item) => getId(item) === id));

		if(overContainer === undefined) {
			return;
		}

		const overIndex = finalValue[overContainer].findIndex((item) => getId(item) === id);

		if(overContainer === origin.container && overIndex === origin.index) {
			return;
		}

		own.onValueCommit(finalValue, {
			kind: "item",
			event,
			activeContainer: origin.container === undefined ? overContainer : origin.container,
			activeIndex: origin.index,
			overContainer,
			overIndex,
			previousValue: origin.value
		});
	};

	const clearOrigin = () => {
		origin.value = null;
		origin.container = undefined;
		origin.index = -1;
	};

	const dnd = createDnd({
		containerOf: (id) => (isColumn(id) ? BOARD : findContainer(id)),
		itemsOf: (key) => (key === BOARD ? columnIds() : (columns()[key] || []).map(getId)),
		collisionDetection,
		findNode: (id) => {
			const slot = isColumn(id) ? "kanban-column" : "kanban-item";

			return Array.from(root.querySelectorAll(`[data-slot=${slot}]`)).find((candidate) => candidate.getAttribute("data-value") === id) || null;
		},
		accessibility: own.accessibility,
		onDragStart: (event) => {
			last.overId = null;
			call(own.onDragStart, event);

			if(own.onValueCommit || own.restoreOnCancel) {
				const id = event.active.id;
				const container = isColumn(id) ? id : findContainer(id);

				origin.value = columns();
				origin.container = container;
				origin.index = isColumn(id) ? columnIds().indexOf(id) : indexIn(container, id);
			}
		},
		onDragOver: (event) => {
			if(own.onMove || !event.over || isColumn(event.active.id)) {
				return;
			}

			const activeContainer = findContainer(event.active.id);
			const overContainer = findContainer(event.over.id);

			if(!activeContainer || !overContainer) {
				return;
			}

			const current = columns();

			if(activeContainer !== overContainer) {
				const activeItems = current[activeContainer].slice();
				const overItems = current[overContainer].slice();
				const activeIndex = indexIn(activeContainer, event.active.id);
				const overIndex = isColumn(event.over.id) ? overItems.length : indexIn(overContainer, event.over.id);
				const moved = activeItems.splice(activeIndex, 1)[0];

				overItems.splice(overIndex, 0, moved);
				setColumns(Object.assign({}, current, { [activeContainer]: activeItems, [overContainer]: overItems }));

				return;
			}

			const activeIndex = indexIn(activeContainer, event.active.id);
			const overIndex = indexIn(activeContainer, event.over.id);

			if(activeIndex !== overIndex) {
				setColumns(Object.assign({}, current, { [activeContainer]: arrayMove(current[activeContainer], activeIndex, overIndex) }));
			}
		},
		onDragCancel: (event) => {
			if(own.restoreOnCancel && origin.value && !own.onMove) {
				setColumns(origin.value);
			} else if(own.onValueCommit && origin.value && !own.onMove) {
				commit(columns(), event, "item");
			}

			clearOrigin();
			last.overId = null;
			call(own.onDragCancel, event);
		},
		onDragEnd: (event) => {
			const activeId = event.active.id;
			const overId = event.over ? event.over.id : null;

			last.overId = null;
			call(own.onDragEnd, event);

			if(overId === null) {
				commit(columns(), event, "item");
				clearOrigin();

				return;
			}

			if(own.onMove && !isColumn(activeId)) {
				const activeContainer = findContainer(activeId);
				const overContainer = findContainer(overId);

				if(activeContainer && overContainer) {
					own.onMove({
						event,
						activeContainer,
						activeIndex: indexIn(activeContainer, activeId),
						overContainer,
						overIndex: isColumn(overId) ? columns()[overContainer].length : indexIn(overContainer, overId)
					});
				}

				clearOrigin();

				return;
			}

			if(isColumn(activeId)) {
				if(isColumn(overId)) {
					const activeIndex = columnIds().indexOf(activeId);
					const overIndex = columnIds().indexOf(overId);

					if(activeIndex !== overIndex) {
						const current = columns();
						const next = arrayMove(Object.keys(current), activeIndex, overIndex)
							.reduce((all, key) => Object.assign(all, { [key]: current[key] }), {});

						setColumns(next);
						commit(next, event, "column");
					}
				}

				clearOrigin();

				return;
			}

			const activeContainer = findContainer(activeId);
			const overContainer = findContainer(overId);

			if(activeContainer && overContainer && activeContainer === overContainer) {
				const activeIndex = indexIn(activeContainer, activeId);
				const overIndex = indexIn(activeContainer, overId);

				if(activeIndex !== overIndex) {
					const current = columns();
					const next = Object.assign({}, current, { [activeContainer]: arrayMove(current[activeContainer], activeIndex, overIndex) });

					setColumns(next);
					commit(next, event, "item");
				} else {
					commit(columns(), event, "item");
				}
			} else {
				commit(columns(), event, "item");
			}

			clearOrigin();
		}
	});

	const kanban = { dnd, columns, getId, isColumn, columnIds };

	root = el(own.as || "div", Object.assign({
		"data-slot": "kanban",
		"data-dragging": () => String(dnd.activeId() !== null)
	}, rest, {
		class: () => cn(dnd.activeId() !== null && "cursor-grabbing!", own.class)
	}), ...children);

	DndContext.provide(root, dnd);
	KanbanContext.provide(root, kanban);

	const fragment = document.createDocumentFragment();

	fragment.append(root, ...dnd.accessibility());

	return fragment;
};

/** The grid of columns. */
export const KanbanBoard = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "as"]);

	return el(own.as || "div", Object.assign({ "data-slot": "kanban-board" }, rest, {
		class: cn("grid auto-rows-fr gap-4 sm:grid-cols-3", own.class)
	}), ...children);
};

/**
 * One column: draggable by its KanbanColumnHandle, and a drop target.
 *
 * @param {object} props
 * @param {string} props.value the column's key in the Kanban value
 * @param {boolean} [props.disabled]
 * @param {string} [props.as] tag (default div)
 */
export const KanbanColumn = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "disabled", "as"]);
	const id = String(own.value);

	if(inOverlay()) {
		return ColumnContext.provide(el(own.as || "div", Object.assign({
			"data-slot": "kanban-column",
			"data-value": id,
			"data-dragging": "true"
		}, rest, { class: cn("group/kanban-column flex flex-col", own.class) }), ...children), { overlay: true, dragging: () => true });
	}

	const local = state({ kanban: null });
	const dnd = () => (local.kanban ? local.kanban.dnd : null);
	const self = () => Boolean(local.kanban && local.kanban.dnd.isDragging(id));
	const node = el(own.as || "div", Object.assign({
		"data-slot": "kanban-column",
		"data-value": id,
		"data-dragging": () => String(self()),
		"data-disabled": own.disabled === undefined ? null : String(own.disabled)
	}, rest, {
		class: () => cn("group/kanban-column flex flex-col", self() && "opacity-50 z-50", own.disabled && "opacity-50", own.class)
	}), ...children);

	KanbanContext.watch(node, (kanban) => {
		local.kanban = kanban;

		if(kanban) {
			kanban.dnd.register(id, node, own.disabled);
			followTransform(node, kanban.dnd, id);
		}
	});

	return ColumnContext.provide(node, {
		overlay: false,
		id,
		dnd,
		self,
		disabled: own.disabled,
		dragging: () => {
			const active = local.kanban ? local.kanban.dnd.activeId() : null;

			return Boolean(active !== null && local.kanban.isColumn(active));
		}
	});
};

/**
 * Wire a handle element to its column/item: dnd-kit's listeners, the
 * draggable attributes (column handles only) and the reactive state.
 */
const wireHandle = (node, context, options) => {
	const local = state({ part: null });
	const cursor = options.cursor === undefined ? true : options.cursor;

	node.addEventListener("pointerdown", (event) => {
		const part = local.part;

		if(part && !part.overlay && part.dnd()) {
			part.dnd().listeners(() => part.id).onpointerdown(event);
		}
	});
	node.addEventListener("keydown", (event) => {
		const part = local.part;

		if(part && !part.overlay && part.dnd()) {
			part.dnd().registerActivator(part.id, node);
			part.dnd().listeners(() => part.id).onkeydown(event);
		}
	});

	context.watch(node, (part) => {
		local.part = part;
	});

	effect(() => {
		const part = local.part;
		const dragging = Boolean(part && part.dragging());
		const set = (name, value) => (value === null ? node.removeAttribute(name) : node.setAttribute(name, value));

		set("data-dragging", String(dragging));
		if(part && part.overlay) {
			set("data-disabled", "false");
		} else {
			set("data-disabled", part && part.disabled !== undefined ? String(part.disabled) : null);
		}

		if(options.attributes && part && !part.overlay) {
			const dnd = part.dnd();

			set("role", "button");
			set("tabindex", "0");
			set("aria-disabled", String(Boolean(part.disabled)));
			set("aria-pressed", dnd && dnd.isDragging(part.id) ? "true" : null);
			set("aria-roledescription", "sortable");
			set("aria-describedby", dnd ? dnd.describedById : null);
		}

		if(cursor) {
			node.classList.toggle("cursor-grabbing!", dragging);
			node.classList.toggle("cursor-grab!", !dragging);
		}
	});

	return node;
};

const COLUMN_HANDLE_CLASS = "opacity-0 transition-opacity group-hover/kanban-column:opacity-100 focus-visible:opacity-100 has-focus-visible:opacity-100";

/**
 * The column's drag handle. `render(props)` builds the element (e.g. a
 * Button) from the handle's props; otherwise it is a div.
 *
 * @param {object} [props]
 * @param {boolean} [props.cursor] grab/grabbing cursor (default true)
 * @param {Function} [props.render] (props) => Element
 * @param {string} [props.as] tag (default div)
 */
export const KanbanColumnHandle = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "cursor", "render", "as"]);
	const handleProps = Object.assign({ "data-slot": "kanban-column-handle" }, rest, {
		class: cn(COLUMN_HANDLE_CLASS, own.cursor === false ? null : "cursor-grab!", own.class)
	});
	const node = own.render ? own.render(handleProps, ...children) : el(own.as || "div", handleProps, ...children);

	return wireHandle(node, ColumnContext, { cursor: own.cursor, attributes: true });
};

/**
 * One card: draggable by a KanbanItemHandle inside, and a drop target.
 *
 * @param {object} props
 * @param {string} props.value the id `getItemValue` returns for this item
 * @param {boolean} [props.disabled]
 * @param {string} [props.as] tag (default div)
 */
export const KanbanItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "disabled", "as"]);
	const id = String(own.value);

	if(inOverlay()) {
		return ItemContext.provide(el(own.as || "div", Object.assign({
			"data-slot": "kanban-item",
			"data-value": id,
			"data-dragging": "true"
		}, rest, { class: cn(own.class) }), ...children), { overlay: true, dragging: () => true });
	}

	const local = state({ kanban: null });
	const dnd = () => (local.kanban ? local.kanban.dnd : null);
	const self = () => Boolean(local.kanban && local.kanban.dnd.isDragging(id));
	const node = el(own.as || "div", Object.assign({
		"data-slot": "kanban-item",
		"data-value": id,
		"data-dragging": () => String(self()),
		"data-disabled": own.disabled === undefined ? null : String(own.disabled)
	}, sortableAttributes(dnd, id, own.disabled), rest, {
		class: () => cn(self() && "opacity-50 z-50", own.disabled && "opacity-50", own.class)
	}), ...children);

	KanbanContext.watch(node, (kanban) => {
		local.kanban = kanban;

		if(kanban) {
			kanban.dnd.register(id, node, own.disabled);
			followTransform(node, kanban.dnd, id);
		}
	});

	return ItemContext.provide(node, {
		overlay: false,
		id,
		dnd,
		disabled: own.disabled,
		dragging: () => {
			const active = local.kanban ? local.kanban.dnd.activeId() : null;

			return Boolean(active !== null && !local.kanban.isColumn(active));
		}
	});
};

/**
 * The grip (or the whole card) that starts a drag of the enclosing KanbanItem.
 *
 * @param {object} [props]
 * @param {boolean} [props.cursor] grab/grabbing cursor (default true)
 * @param {string} [props.as] tag (default div)
 */
export const KanbanItemHandle = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "cursor", "as"]);
	const node = el(own.as || "div", Object.assign({ "data-slot": "kanban-item-handle" }, rest, {
		class: cn(own.cursor === false ? null : "cursor-grab!", own.class)
	}), ...children);

	return wireHandle(node, ItemContext, { cursor: own.cursor, attributes: false });
};

/**
 * A column's list of items.
 *
 * @param {object} props
 * @param {string} props.value the column's key
 */
export const KanbanColumnContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "value", "as"]);

	return el(own.as || "div", Object.assign({ "data-slot": "kanban-column-content" }, rest, {
		class: cn("flex flex-col gap-2", own.class)
	}), ...children);
};

/**
 * The drag preview: `children`, or `({ value, variant }) => children` with
 * variant "column" | "item", drawn in a fixed layer that follows the drag.
 * Parts built inside render as previews (no drag wiring).
 */
export const KanbanOverlay = (...args) => {
	const { props, children } = parseArgs(args);
	const [own] = pick(props, ["class"]);
	const render = children.length === 1 && typeof children[0] === "function" ? children[0] : null;
	const anchor = document.createElement("template");
	const attached = { done: false };

	KanbanContext.watch(anchor, (kanban) => {
		if(!kanban || attached.done) {
			return;
		}

		attached.done = true;
		attachOverlay(kanban.dnd, {
			className: () => cn("z-50", kanban.dnd.activeId() !== null && "cursor-grabbing", own.class),
			render: (id) => overlayScope(() => {
				if(render) {
					return render({ value: id, variant: kanban.isColumn(id) ? "column" : "item" });
				}

				return children;
			})
		});
	});

	return anchor;
};
