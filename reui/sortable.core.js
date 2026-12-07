/**
 * reui/sortable.core.js — the drag-and-drop engine behind Sortable and Kanban:
 * a small, framework-free stand-in for the parts of @dnd-kit/core and
 * @dnd-kit/sortable that ReUI uses. Internal (not exported from the entry).
 *
 * - Sensors: a pointer sensor (mouse: activates past 10px; touch/pen: after a
 *   250ms press that moves less than 5px) and a keyboard sensor (Space/Enter
 *   pick up and drop, Escape cancels, arrows move to the next sortable).
 * - Collision detection: rectIntersection (default), closestCenter,
 *   closestCorners, pointerWithin, on transform-agnostic rects.
 * - Sortable strategy: items of the active one's container shift to preview
 *   the drop (rectSortingStrategy), with a 200ms transform transition.
 * - Accessibility: dnd-kit's hidden instructions and assertive live region,
 *   with its default announcements, and `aria-describedby` wiring.
 * - Overlay: a fixed element portaled to <body> that follows the drag.
 *
 * Ported from ReUI (https://reui.io, MIT, Keenthemes), after dnd-kit (MIT).
 */

import { el, state, scoped } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";

const MOUSE_DISTANCE = 10;
const TOUCH_DELAY = 250;
const TOUCH_TOLERANCE = 5;
const SORT_TRANSITION = "transform 200ms ease";
const KEYBOARD_START = ["Space", "Enter"];
const KEYBOARD_END = ["Space", "Enter", "Tab"];
const KEYBOARD_CANCEL = ["Escape"];
const KEYBOARD_DIRECTIONS = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"];

export const SCREEN_READER_INSTRUCTIONS = "\n    To pick up a draggable item, press the space bar.\n    While dragging, use the arrow keys to move the item.\n    Press space again to drop the item in its new position, or press escape to cancel.\n  ";

export const defaultAnnouncements = {
	onDragStart: ({ active }) => `Picked up draggable item ${active.id}.`,
	onDragOver: ({ active, over }) => (over
		? `Draggable item ${active.id} was moved over droppable area ${over.id}.`
		: `Draggable item ${active.id} is no longer over a droppable area.`),
	onDragEnd: ({ active, over }) => (over
		? `Draggable item ${active.id} was dropped over droppable area ${over.id}`
		: `Draggable item ${active.id} was dropped.`),
	onDragCancel: ({ active }) => `Dragging was cancelled. Draggable item ${active.id} was dropped.`
};

/** The engine a Sortable/Kanban root provides to its parts. */
export const DndContext = createContext(null);

let instances = 0;
let overlayDepth = 0;

/** True while overlay content is being built: parts render their overlay variant. */
export const inOverlay = () => overlayDepth > 0;

/** Build overlay content: parts built inside `fn` render as drag previews. */
export const overlayScope = (fn) => {
	overlayDepth += 1;

	try {
		return fn();
	} finally {
		overlayDepth -= 1;
	}
};

/** Move one entry of an array (a copy) from `from` to `to`. */
export const arrayMove = (array, from, to) => {
	const next = array.slice();

	next.splice(to < 0 ? next.length + to : to, 0, next.splice(from, 1)[0]);

	return next;
};

/** A `[state, "key"]` binding, told apart from a two-entry array of items. */
export const isBinding = (source) => Array.isArray(source) && source.length === 2 &&
	typeof source[0] === "object" && source[0] !== null && !Array.isArray(source[0]) && typeof source[1] === "string";

/**
 * Read/write access to a value given as a plain value, thunk, or `[state, key]`.
 *
 * @param {*} source
 * @param {Function} [onChange] (value) => void
 * @returns {{ get: Function, set: Function }}
 */
export const valueSource = (source, onChange) => {
	const local = state({ value: isBinding(source) || typeof source === "function" ? null : source });

	return {
		get: () => {
			if(isBinding(source)) {
				return source[0][source[1]];
			}

			return typeof source === "function" ? source() : local.value;
		},
		set: (value) => {
			if(isBinding(source)) {
				source[0][source[1]] = value;
			} else if(typeof source !== "function") {
				local.value = value;
			}

			if(onChange) {
				onChange(value);
			}
		}
	};
};

/**
 * Run `fn` (a value change that may move nodes) and give focus back to the
 * element that had it if the move blurred it, as React does after a commit
 * (moving a node with insertBefore drops its focus).
 */
export const keepFocus = (fn) => {
	const active = document.activeElement;
	const result = fn();

	if(active && active !== document.body && active.isConnected && document.activeElement !== active && typeof active.focus === "function") {
		active.focus({ preventScroll: true });
	}

	return result;
};

/** Item attributes dnd-kit's useSortable spreads on a draggable. */
export const sortableAttributes = (dnd, id, disabled) => ({
	role: "button",
	tabindex: "0",
	"aria-disabled": String(Boolean(disabled)),
	"aria-pressed": () => (dnd() && dnd().isDragging(id) ? "true" : null),
	"aria-roledescription": "sortable",
	"aria-describedby": () => (dnd() ? dnd().describedById : null)
});

/** Keep a sortable node's sorting transform in step with the engine. */
export const followTransform = (node, dnd, id) => {
	const transform = dnd.transformOf(id);

	node.style.transform = transform;
	node.style.transition = transform || dnd.activeId() !== null ? dnd.transitionOf() : "";
};

/**
 * A copy of a sortable node to draw in the drag overlay, as ReUI renders
 * the active child there: no draggable attributes, `data-dragging=true`,
 * handles in their dragging state.
 */
export const overlayCopy = (node, className, slot) => {
	const copy = node.cloneNode(true);

	["role", "tabindex", "aria-disabled", "aria-pressed", "aria-roledescription", "aria-describedby", "style", "data-disabled"]
		.forEach((name) => copy.removeAttribute(name));
	copy.setAttribute("data-dragging", "true");
	copy.setAttribute("class", className);
	copy.querySelectorAll(`[data-slot=${slot}]`).forEach((handle) => {
		handle.setAttribute("data-dragging", "true");
		handle.setAttribute("data-disabled", "false");

		if(handle.classList.contains("cursor-grab!")) {
			handle.classList.replace("cursor-grab!", "cursor-grabbing!");
		}
	});

	return copy;
};

// Geometry ---------------------------------------------------------------

/** The element's client rect with its own CSS translate taken out. */
export const measure = (node) => {
	const rect = node.getBoundingClientRect();
	const transform = getComputedStyle(node).transform;
	const match = transform && transform !== "none" ? transform.match(/^matrix(3d)?\((.*)\)$/) : null;
	const values = match ? match[2].split(",").map(Number) : null;
	const x = values ? (match[1] ? values[12] : values[4]) : 0;
	const y = values ? (match[1] ? values[13] : values[5]) : 0;
	const left = rect.left - x;
	const top = rect.top - y;

	return { left, top, width: rect.width, height: rect.height, right: left + rect.width, bottom: top + rect.height };
};

const translateRect = (rect, delta) => ({
	left: rect.left + delta.x,
	top: rect.top + delta.y,
	width: rect.width,
	height: rect.height,
	right: rect.right + delta.x,
	bottom: rect.bottom + delta.y
});

const centerOf = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
const cornersOf = (rect) => [
	{ x: rect.left, y: rect.top },
	{ x: rect.left + rect.width, y: rect.top },
	{ x: rect.left, y: rect.top + rect.height },
	{ x: rect.left + rect.width, y: rect.top + rect.height }
];
const distance = (a, b) => Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
const ascending = (a, b) => a.value - b.value;
const descending = (a, b) => b.value - a.value;

/**
 * Collision detection over `{ collisionRect, droppableRects: Map, droppableContainers: [{ id }], pointerCoordinates }`,
 * returning `[{ id, value }]` best first, like dnd-kit's.
 */
export const closestCenter = ({ collisionRect, droppableRects, droppableContainers }) => {
	const center = centerOf(collisionRect);

	return droppableContainers
		.filter((container) => droppableRects.has(container.id))
		.map((container) => ({ id: container.id, value: distance(centerOf(droppableRects.get(container.id)), center) }))
		.sort(ascending);
};

export const closestCorners = ({ collisionRect, droppableRects, droppableContainers }) => {
	const corners = cornersOf(collisionRect);

	return droppableContainers
		.filter((container) => droppableRects.has(container.id))
		.map((container) => {
			const total = cornersOf(droppableRects.get(container.id))
				.reduce((sum, corner, index) => sum + distance(corners[index], corner), 0);

			return { id: container.id, value: Number((total / 4).toFixed(4)) };
		})
		.sort(ascending);
};

const intersectionRatio = (entry, target) => {
	const top = Math.max(target.top, entry.top);
	const left = Math.max(target.left, entry.left);
	const right = Math.min(target.left + target.width, entry.left + entry.width);
	const bottom = Math.min(target.top + target.height, entry.top + entry.height);

	if(left < right && top < bottom) {
		const overlap = (right - left) * (bottom - top);

		return Number((overlap / (target.width * target.height + entry.width * entry.height - overlap)).toFixed(4));
	}

	return 0;
};

export const rectIntersection = ({ collisionRect, droppableRects, droppableContainers }) => droppableContainers
	.filter((container) => droppableRects.has(container.id))
	.map((container) => ({ id: container.id, value: intersectionRatio(droppableRects.get(container.id), collisionRect) }))
	.filter((collision) => collision.value > 0)
	.sort(descending);

export const pointerWithin = ({ droppableRects, droppableContainers, pointerCoordinates }) => {
	if(!pointerCoordinates) {
		return [];
	}

	return droppableContainers
		.filter((container) => {
			const rect = droppableRects.get(container.id);

			return rect && rect.top <= pointerCoordinates.y && pointerCoordinates.y <= rect.bottom &&
				rect.left <= pointerCoordinates.x && pointerCoordinates.x <= rect.right;
		})
		.map((container) => ({
			id: container.id,
			value: cornersOf(droppableRects.get(container.id)).reduce((sum, corner) => sum + distance(pointerCoordinates, corner), 0) / 4
		}))
		.sort(ascending);
};

export const getFirstCollision = (collisions) => (collisions && collisions.length ? collisions[0].id : null);

// Engine -----------------------------------------------------------------

/**
 * Create a drag-and-drop context.
 *
 * @param {object} options
 * @param {Function} options.containerOf (id) => container key of a sortable, or undefined
 * @param {Function} options.itemsOf (containerKey) => ordered ids of that container
 * @param {Function} [options.collisionDetection] (args) => collisions; default rectIntersection
 * @param {Function} [options.findNode] (id) => the sortable's element when its registered one left the DOM
 * @param {Function} [options.onDragStart] ({ active }) => void
 * @param {Function} [options.onDragOver] ({ active, over }) => void
 * @param {Function} [options.onDragEnd] ({ active, over }) => void
 * @param {Function} [options.onDragCancel] ({ active, over }) => void
 * @param {object} [options.accessibility] `{ announcements, screenReaderInstructions: { draggable } }`
 * @returns {object} the engine
 */
export const createDnd = (options) => {
	instances += 1;
	const accessibility = options.accessibility || {};
	const announcements = Object.assign({}, defaultAnnouncements, accessibility.announcements || {});
	const instructions = accessibility.screenReaderInstructions && accessibility.screenReaderInstructions.draggable !== undefined
		? accessibility.screenReaderInstructions.draggable
		: SCREEN_READER_INSTRUCTIONS;
	const s = state({ activeId: null, overId: null, announcement: "", transforms: {} });
	const nodes = new Map();
	const activators = new Map();
	const disabled = new Map();
	const overlays = [];
	// The drag in flight (not reactive).
	let drag = null;

	// A sortable rebuilt mid-drag (a Kanban card moved to another column)
	// registers on a microtask; until then, find its new node in the DOM.
	const node = (id) => {
		const found = nodes.get(id);

		if(found && found.isConnected) {
			return found;
		}

		const fresh = options.findNode ? options.findNode(id) : null;

		if(fresh) {
			nodes.set(id, fresh);
		}

		return fresh;
	};

	const droppables = () => Array.from(nodes.keys())
		.filter((id) => node(id) && !disabled.get(id))
		.map((id) => ({ id, data: { containerId: options.containerOf(id) } }));

	// dnd-kit's droppable measuring: rects are measured when the drag starts
	// and then kept, except for the items of a container whose item list
	// changed (SortableContext re-measures them), a droppable whose size
	// changed (its ResizeObserver), and a node mounted since (a card rebuilt
	// in another column). Others keep a stale rect when the layout shifts, and
	// collision detection sees what dnd-kit sees.
	const containerItems = () => {
		const keys = new Set(droppables().map((entry) => entry.data.containerId).filter((key) => key !== undefined));

		return new Map(Array.from(keys).map((key) => [key, options.itemsOf(key).join("\u0000")]));
	};

	const measureAll = () => {
		const items = containerItems();
		const changed = new Set(Array.from(items.keys()).filter((key) => drag.items.get(key) !== items.get(key)));

		drag.items = items;

		return new Map(droppables().map((entry) => {
			const element = node(entry.id);
			const known = drag.rects.get(entry.id);
			const rect = measure(element);
			const keep = known
				&& known.element === element
				&& !changed.has(entry.data.containerId)
				&& known.rect.width === rect.width
				&& known.rect.height === rect.height;

			if(keep) {
				return [entry.id, known.rect];
			}

			drag.rects.set(entry.id, { element, rect });

			return [entry.id, rect];
		}));
	};

	const announce = (text) => {
		if(text !== null && text !== undefined) {
			s.announcement = text;
		}
	};

	const event = () => ({
		active: { id: drag.id, data: { containerId: options.containerOf(drag.id) } },
		over: s.overId === null ? null : { id: s.overId, data: { containerId: options.containerOf(s.overId) } },
		delta: drag.delta,
		activatorEvent: drag.activatorEvent
	});

	const collisionArgs = () => {
		const droppableRects = measureAll();

		return {
			active: { id: drag.id },
			collisionRect: translateRect(drag.rect, drag.delta),
			droppableRects,
			droppableContainers: droppables(),
			pointerCoordinates: drag.pointer ? { x: drag.pointer.x + drag.delta.x, y: drag.pointer.y + drag.delta.y } : null
		};
	};

	// The sorting preview: in each container holding both the active and the
	// over item, everything shifts to where arrayMove would put it.
	const sortTransforms = (rects) => {
		const transforms = {};
		const activeContainer = options.containerOf(drag.id);

		if(s.overId === null || activeContainer === undefined || options.containerOf(s.overId) !== activeContainer) {
			return transforms;
		}

		const ids = options.itemsOf(activeContainer).filter((id) => rects.has(id));
		const activeIndex = ids.indexOf(drag.id);
		const overIndex = ids.indexOf(s.overId);

		if(activeIndex === -1 || overIndex === -1) {
			return transforms;
		}

		const moved = arrayMove(ids.map((id) => rects.get(id)), overIndex, activeIndex);

		ids.forEach((id, index) => {
			const from = rects.get(id);
			const to = moved[index];

			if(to.left !== from.left || to.top !== from.top) {
				transforms[id] = { x: to.left - from.left, y: to.top - from.top };
			}
		});

		return transforms;
	};

	// Re-run collision detection until `over` settles: a dragOver handler
	// (Kanban's live preview) can move things, and a card it rebuilt elsewhere
	// can be the next thing under the drag, as dnd-kit's re-render would find.
	const detect = () => {
		const passes = 10;
		const run = (left) => {
			const args = collisionArgs();
			const collisions = (options.collisionDetection || rectIntersection)(args);
			const overId = getFirstCollision(collisions);

			if(overId === s.overId || left === 0) {
				s.transforms = sortTransforms(args.droppableRects);

				return;
			}

			s.overId = overId;

			if(options.onDragOver) {
				options.onDragOver(event());
			}

			announce(announcements.onDragOver(event()));
			run(left - 1);
		};

		run(passes);
	};

	const moveOverlays = () => overlays.forEach((overlay) => overlay.place(drag));

	const finish = (kind) => {
		if(!drag) {
			return;
		}

		const ended = drag;
		const info = event();

		ended.cleanup.forEach((fn) => fn());
		drag = null;
		s.transforms = {};
		s.activeId = null;
		s.overId = null;
		overlays.forEach((overlay) => overlay.place(null));

		if(kind === "end") {
			if(options.onDragEnd) {
				options.onDragEnd(info);
			}

			announce(announcements.onDragEnd(info));
		} else {
			if(options.onDragCancel) {
				options.onDragCancel(info);
			}

			announce(announcements.onDragCancel(info));
		}

		// dnd-kit's RestoreFocus: after a keyboard drag, focus goes back to the
		// activator (the node may have moved or been rebuilt).
		if(ended.keyboard) {
			requestAnimationFrame(() => {
				const target = [activators.get(ended.id), node(ended.id)].find((candidate) => candidate && candidate.isConnected);

				if(target && document.activeElement !== ended.activatorEvent.target) {
					target.focus();
				}
			});
		}
	};

	const start = (id, init) => {
		const activeNode = node(id);

		if(!activeNode) {
			return;
		}

		drag = Object.assign({
			id,
			rect: measure(activeNode),
			delta: { x: 0, y: 0 },
			rects: new Map(),
			items: new Map(),
			cleanup: []
		}, init);
		s.activeId = id;

		if(options.onDragStart) {
			options.onDragStart(event());
		}

		announce(announcements.onDragStart(event()));
		moveOverlays();
		detect();
	};

	// Pointer sensor (mouse / touch / pen) ---------------------------------
	const pointerDown = (id, downEvent) => {
		if(drag || downEvent.button !== 0 || disabled.get(id)) {
			return;
		}

		const origin = { x: downEvent.clientX, y: downEvent.clientY };
		const touch = downEvent.pointerType === "touch" || downEvent.pointerType === "pen";
		const pending = { active: false, timer: null };
		const listeners = [];
		const listen = (target, type, fn, opts) => {
			target.addEventListener(type, fn, opts);
			listeners.push(() => target.removeEventListener(type, fn, opts));
		};
		const release = () => {
			clearTimeout(pending.timer);
			listeners.forEach((fn) => fn());
		};
		const swallowClick = (clickEvent) => clickEvent.stopPropagation();
		const preventDefault = (anyEvent) => anyEvent.preventDefault();
		const activate = () => {
			pending.active = true;
			start(id, { pointer: origin, activatorEvent: downEvent, keyboard: false, cleanup: [release] });
			listen(document, "click", swallowClick, true);
			listen(document, "selectstart", preventDefault);
			const selection = window.getSelection ? window.getSelection() : null;

			if(selection) {
				selection.removeAllRanges();
			}
		};

		if(touch) {
			pending.timer = setTimeout(activate, TOUCH_DELAY);
		}

		listen(document, "pointermove", (moveEvent) => {
			const delta = { x: moveEvent.clientX - origin.x, y: moveEvent.clientY - origin.y };
			const moved = Math.sqrt(delta.x * delta.x + delta.y * delta.y);

			if(!pending.active) {
				if(touch && moved > TOUCH_TOLERANCE) {
					release();
				} else if(!touch && moved > MOUSE_DISTANCE) {
					activate();
				}

				return;
			}

			if(moveEvent.cancelable) {
				moveEvent.preventDefault();
			}

			drag.delta = delta;
			moveOverlays();
			detect();
		});
		listen(document, "pointerup", () => {
			if(pending.active) {
				// The click that follows this mouseup is part of the drag.
				setTimeout(() => document.removeEventListener("click", swallowClick, true));
				finish("end");
			} else {
				release();
			}
		});
		listen(document, "pointercancel", () => (pending.active ? finish("cancel") : release()));
		listen(document, "keydown", (keyEvent) => {
			if(keyEvent.key === "Escape" && pending.active) {
				keyEvent.preventDefault();
				finish("cancel");
			}
		});
		listen(window, "dragstart", preventDefault);
		listen(window, "contextmenu", preventDefault);
	};

	// Keyboard sensor --------------------------------------------------------
	// @dnd-kit/sortable's sortableKeyboardCoordinates: jump to the nearest
	// droppable in the arrow's direction.
	const keyboardCoordinates = (keyEvent, current) => {
		const args = collisionArgs();
		const rect = args.collisionRect;
		const candidates = args.droppableContainers.filter((container) => {
			const target = args.droppableRects.get(container.id);

			switch (keyEvent.code) {
				case "ArrowDown": return rect.top < target.top;
				case "ArrowUp": return rect.top > target.top;
				case "ArrowLeft": return rect.left > target.left;
				case "ArrowRight": return rect.left < target.left;
				default: return false;
			}
		});
		const collisions = closestCorners(Object.assign({}, args, { droppableContainers: candidates }));
		const first = getFirstCollision(collisions);
		const closest = first === s.overId && collisions.length > 1 ? collisions[1].id : first;

		if(closest === null) {
			return current;
		}

		const target = args.droppableRects.get(closest);
		const activeContainer = options.containerOf(drag.id);
		const sameContainer = activeContainer !== undefined && activeContainer === options.containerOf(closest);
		const ids = sameContainer ? options.itemsOf(activeContainer) : [];
		const after = sameContainer && ids.indexOf(closest) > ids.indexOf(drag.id);
		const offset = sameContainer && after
			? { x: rect.width - target.width, y: rect.height - target.height }
			: { x: 0, y: 0 };

		return offset.x && offset.y
			? { x: target.left, y: target.top }
			: { x: target.left - offset.x, y: target.top - offset.y };
	};

	const keyDown = (id, downEvent) => {
		if(drag || disabled.get(id) || !KEYBOARD_START.includes(downEvent.code)) {
			return;
		}

		downEvent.preventDefault();
		const handler = (keyEvent) => {
			if(KEYBOARD_END.includes(keyEvent.code)) {
				keyEvent.preventDefault();
				finish("end");
			} else if(KEYBOARD_CANCEL.includes(keyEvent.code)) {
				keyEvent.preventDefault();
				finish("cancel");
			} else if(KEYBOARD_DIRECTIONS.includes(keyEvent.code)) {
				keyEvent.preventDefault();
				const rect = translateRect(drag.rect, drag.delta);
				const current = { x: rect.left, y: rect.top };
				const next = keyboardCoordinates(keyEvent, current);

				if(next.x === current.x && next.y === current.y) {
					return;
				}

				drag.delta = { x: drag.delta.x + next.x - current.x, y: drag.delta.y + next.y - current.y };
				moveOverlays();
				detect();
			}
		};
		// Listen from the next task, so this keydown doesn't also drop.
		const timer = setTimeout(() => window.addEventListener("keydown", handler));

		start(id, {
			pointer: null,
			activatorEvent: downEvent,
			keyboard: true,
			cleanup: [() => {
				clearTimeout(timer);
				window.removeEventListener("keydown", handler);
			}]
		});
	};

	const dnd = {
		id: instances,
		describedById: `DndDescribedBy-${instances}`,
		liveRegionId: `DndLiveRegion-${instances}`,
		state: s,
		activeId: () => s.activeId,
		overId: () => s.overId,
		isDragging: (id) => s.activeId === id,
		/** Register the node of a draggable/droppable sortable (the latest one wins). */
		register: (id, element, isDisabled) => {
			nodes.set(id, element);
			disabled.set(id, Boolean(isDisabled));
		},
		/** Register the element whose keyboard focus a keyboard drop restores. */
		registerActivator: (id, element) => {
			activators.set(id, element);
		},
		/** Listeners for an activator (handle) of `id`. */
		listeners: (id) => ({
			onpointerdown: (downEvent) => pointerDown(id(), downEvent),
			onkeydown: (downEvent) => keyDown(id(), downEvent)
		}),
		/** The transform thunk for a sortable's `style`. */
		transformOf: (id) => {
			const offset = s.transforms[id];

			return offset ? `translate3d(${offset.x}px, ${offset.y}px, 0)` : "";
		},
		transitionOf: () => (s.activeId === null ? "" : SORT_TRANSITION),
		addOverlay: (overlay) => {
			overlays.push(overlay);
		},
		cancel: () => finish("cancel"),
		/** dnd-kit's HiddenText + LiveRegion, rendered after the root. */
		accessibility: () => [
			el("div", { id: dnd.describedById, style: "display: none;" }, instructions),
			el("div", {
				id: dnd.liveRegionId,
				role: "status",
				"aria-live": "assertive",
				"aria-atomic": "true",
				style: "position: fixed; top: 0px; left: 0px; width: 1px; height: 1px; margin: -1px; border: 0px; padding: 0px; overflow: hidden; clip: rect(0px, 0px, 0px, 0px); clip-path: inset(100%); white-space: nowrap;"
			}, () => s.announcement)
		]
	};

	return dnd;
};

/**
 * Overlay host: a fixed element in <body> placed over the dragged rect,
 * following the drag. `render(activeId)` builds its content per drag.
 *
 * @param {object} dnd the engine
 * @param {object} options
 * @param {Function} options.className () => class string
 * @param {Function} options.render (activeId) => Renderable
 */
export const attachOverlay = (dnd, options) => {
	const current = { node: null, dispose: null, id: null };

	dnd.addOverlay({
		place: (drag) => {
			if(!drag) {
				if(current.node) {
					current.dispose();
					current.node.remove();
				}

				current.node = null;
				current.id = null;

				return;
			}

			if(current.id !== drag.id) {
				if(current.node) {
					current.dispose();
					current.node.remove();
				}

				const built = scoped(() => el("div", { class: options.className() }, options.render(drag.id)));

				current.node = built.value;
				current.dispose = built.dispose;
				current.id = drag.id;
				Object.assign(current.node.style, {
					position: "fixed",
					boxSizing: "border-box",
					touchAction: "none",
					left: "0px",
					top: "0px"
				});
				document.body.append(current.node);
			}

			Object.assign(current.node.style, {
				width: `${drag.rect.width}px`,
				height: `${drag.rect.height}px`,
				transform: `translate3d(${drag.rect.left + drag.delta.x}px, ${drag.rect.top + drag.delta.y}px, 0)`
			});
		}
	});
};
