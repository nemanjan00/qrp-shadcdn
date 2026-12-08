/**
 * components/resizable.js — Resizable panel groups (shadcn wraps
 * react-resizable-panels).
 *
 *   ResizablePanelGroup({ orientation: "horizontal" },
 *     ResizablePanel({ defaultSize: 25, minSize: 15 }, sidebar),
 *     ResizableHandle({ withHandle: true }),
 *     ResizablePanel({ defaultSize: 75 }, content))
 *
 * A plain number is a percentage of the group. A string carries a unit, as in
 * react-resizable-panels v4: "25%", "200px", "10rem", "2em", "30vh", "30vw";
 * a string with no unit ("25") is a percentage too. (v4 reads a bare NUMBER as
 * pixels; here it stays a percentage, as it always was, so write "200px".)
 * Sizes in other units resolve once the group is laid out, and again when it
 * resizes. Default sizes that do not add up to 100% are scaled to fill it.
 *
 * Drag a handle, or focus it and use the arrow keys (Home/End jump to the
 * limits). A drag past a panel's minimum pushes the panels beyond it.
 * `onLayout(sizes)` reports changes as an array, `onLayoutChange(layout)` (v4)
 * as `{ [panelId]: size }`; `direction` is an alias of `orientation`.
 * https://ui.shadcn.com/docs/components/resizable
 */

import { el } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, uid } from "../utils/index.js";
import { GripVerticalIcon } from "../icons/index.js";

const KEYBOARD_STEP = 10;

/** Raw size props of each panel, by panel element. */
const specs = new WeakMap();

/** react-resizable-panels rounds every percentage to 3 decimals. */
const round = (value) => parseFloat(value.toFixed(3));
const sum = (values) => values.reduce((total, value) => total + value, 0);

const UNITS = ["px", "%", "rem", "em", "vh", "vw"];

/**
 * A size prop as [value, unit]: numbers are percentages, strings carry a unit
 * (none means percent).
 *
 * @param {number|string} size
 * @returns {[number, string]}
 */
const parseSize = (size) => {
	if(typeof size === "number") {
		return [size, "%"];
	}

	const text = String(size).trim();
	const unit = UNITS.find((name) => text.endsWith(name)) || "%";

	return [parseFloat(text), unit];
};

/** Does any panel size need the group's measured length? */
const needsLayout = (spec) => ["defaultSize", "minSize", "maxSize"]
	.some((key) => spec[key] !== undefined && parseSize(spec[key])[1] !== "%");

/**
 * A size prop as a percentage of `axis` pixels (undefined when it can't be
 * resolved yet: no layout).
 *
 * @param {number|string|undefined} size
 * @param {number} axis available length in px
 * @param {Element} node for em
 * @returns {number|undefined}
 */
const toPercent = (size, axis, node) => {
	if(size === undefined) {
		return undefined;
	}

	const [value, unit] = parseSize(size);

	if(unit === "%") {
		return round(value);
	}

	if(axis <= 0) {
		return undefined;
	}

	const view = node.ownerDocument.defaultView || window;
	const fontSize = (target) => parseFloat(view.getComputedStyle(target).fontSize) || 16;
	const pixels = {
		px: () => value,
		rem: () => value * fontSize(node.ownerDocument.documentElement),
		em: () => value * fontSize(node),
		vh: () => (value / 100) * view.innerHeight,
		vw: () => (value / 100) * view.innerWidth
	}[unit]();

	return round((pixels / axis) * 100);
};

/** Clamp a size into a panel's limits (react-resizable-panels' rule, minus collapsing). */
const clampSize = (size, limit) => round(Math.min(limit.maxSize, Math.max(limit.minSize, size)));

/**
 * The starting layout: explicit default sizes, the rest shared evenly, then
 * scaled to 100% and clamped, the rounding left-over given back in order
 * (react-resizable-panels v4's validateLayout).
 *
 * @param {Array<{defaultSize: number|undefined, minSize: number, maxSize: number}>} limits
 * @returns {number[]}
 */
const initialLayout = (limits) => {
	const given = limits.filter((limit) => limit.defaultSize !== undefined);
	const open = limits.length - given.length;
	const share = open === 0 ? 0 : round((100 - sum(given.map((limit) => round(limit.defaultSize)))) / open);
	const raw = limits.map((limit) => (limit.defaultSize === undefined ? share : round(limit.defaultSize)));
	const total = sum(raw);
	const scaled = round(total) === 100 || total <= 0 ? raw : raw.map((size) => (100 / total) * size);
	const clamped = scaled.map((size, i) => clampSize(size, limits[i]));
	const leftover = sum(scaled) - sum(clamped);

	return clamped.reduce((state, size, i) => {
		if(round(state.leftover) === 0) {
			return { leftover: 0, sizes: state.sizes.concat([size]) };
		}

		const next = clampSize(size + state.leftover, limits[i]);

		return { leftover: state.leftover - (next - size), sizes: state.sizes.concat([next]) };
	}, { leftover, sizes: [] }).sizes;
};

/**
 * Move the boundary after panel `index` by `delta` percent: the panel on the
 * growing side takes what the panels on the other side give up, nearest first,
 * each down to its minimum.
 *
 * @param {number[]} from layout to start from
 * @param {object[]} limits per-panel { minSize, maxSize }
 * @param {number} index
 * @param {number} delta
 * @returns {number[]}
 */
const shift = (from, limits, index, delta) => {
	const forward = delta > 0;
	const pivot = forward ? index : index + 1;
	const order = forward
		? from.map((_, i) => i).filter((i) => i > index)
		: from.map((_, i) => i).filter((i) => i <= index).reverse();
	const room = limits[pivot].maxSize - from[pivot];
	const spare = sum(order.map((i) => from[i] - limits[i].minSize));
	const moved = Math.max(0, Math.min(Math.abs(delta), room, spare));
	const taken = order.reduce((state, i) => {
		const take = Math.min(state.left, from[i] - limits[i].minSize);

		return { left: state.left - take, sizes: Object.assign(state.sizes, { [i]: from[i] - take }) };
	}, { left: moved, sizes: from.slice() }).sizes;

	taken[pivot] = from[pivot] + moved;

	return taken.map(round);
};

/**
 * `ResizablePanel({ defaultSize, minSize = 0, maxSize = 100 }, ...children)`.
 * Like react-resizable-panels v4, `class` and `style` go on an inner wrapper
 * that holds the children; other props on the panel itself.
 */
export const ResizablePanel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["defaultSize", "minSize", "maxSize", "class", "style", "id"]);
	const inner = el("div", { class: cn(own.class), style: own.style }, ...children);
	const panel = el("div", Object.assign({
		"data-slot": "resizable-panel",
		"data-panel": "",
		id: own.id || uid("panel")
	}, rest), inner);

	Object.assign(panel.style, { display: "flex", flexBasis: "0px", flexShrink: "1", minWidth: "0", minHeight: "0", maxHeight: "100%" });
	Object.assign(inner.style, { maxHeight: "100%", maxWidth: "100%", flexGrow: "1", overflow: "auto" });

	specs.set(panel, { defaultSize: own.defaultSize, minSize: own.minSize, maxSize: own.maxSize, inner });

	return panel;
};

/**
 * `ResizableHandle({ withHandle })` — the draggable divider between two panels.
 */
export const ResizableHandle = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["withHandle", "class", "disabled"]);

	return el("div", Object.assign({
		"data-slot": "resizable-handle",
		role: "separator",
		tabindex: own.disabled ? null : "0",
		"data-disabled": own.disabled ? "true" : null,
		"data-resize-handle-state": "inactive",
		class: cn("relative flex w-px items-center justify-center bg-border after:absolute after:inset-y-0 after:left-1/2 after:w-1 after:-translate-x-1/2 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-hidden aria-[orientation=horizontal]:h-px aria-[orientation=horizontal]:w-full aria-[orientation=horizontal]:after:left-0 aria-[orientation=horizontal]:after:h-1 aria-[orientation=horizontal]:after:w-full aria-[orientation=horizontal]:after:translate-x-0 aria-[orientation=horizontal]:after:-translate-y-1/2 [&[aria-orientation=horizontal]>div]:rotate-90", own.class)
	}, rest), own.withHandle ? el("div", { class: "z-10 flex h-4 w-3 items-center justify-center rounded-xs border bg-border" }, GripVerticalIcon({ class: "size-2.5" })) : null);
};

/**
 * `ResizablePanelGroup({ orientation, onLayout, onLayoutChange }, ...panelsAndHandles)`.
 *
 * @param {object} [props]
 * @param {("horizontal"|"vertical")} [props.orientation] default horizontal (alias: direction)
 * @param {Function} [props.onLayout] (sizes: number[]) => void
 * @param {Function} [props.onLayoutChange] (layout: { [panelId]: number }) => void
 * @returns {HTMLElement}
 */
export const ResizablePanelGroup = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["orientation", "direction", "onLayout", "onLayoutChange", "class"]);
	const orientation = own.orientation || own.direction || "horizontal";
	const horizontal = orientation === "horizontal";

	const group = el("div", Object.assign({
		"data-slot": "resizable-panel-group",
		"data-panel-group-direction": orientation,
		class: cn("flex h-full w-full data-[panel-group-direction=vertical]:flex-col", own.class)
	}, rest), ...children);

	const panels = [...group.children].filter((node) => specs.has(node));
	const handles = [...group.children].filter((node) => node.getAttribute("data-slot") === "resizable-handle");
	const measured = panels.some((panel) => needsLayout(specs.get(panel)));

	/** Panels' combined length in px: the group minus its handles. */
	const axisSize = () => sum(panels.map((panel) => {
		const rect = panel.getBoundingClientRect();

		return horizontal ? rect.width : rect.height;
	}));

	const limitsFor = (axis) => panels.map((panel) => {
		const spec = specs.get(panel);
		const minSize = toPercent(spec.minSize, axis, panel);
		const maxSize = toPercent(spec.maxSize, axis, panel);

		return {
			defaultSize: toPercent(spec.defaultSize, axis, panel),
			minSize: minSize === undefined ? 0 : minSize,
			maxSize: maxSize === undefined ? 100 : maxSize
		};
	});

	const layout = {
		limits: limitsFor(0),
		sizes: [],
		touched: false
	};

	layout.sizes = initialLayout(layout.limits);

	const apply = () => {
		const sizes = layout.sizes;

		panels.forEach((panel, i) => {
			panel.style.flex = `${sizes[i]} 1 0px`;
			panel.setAttribute("data-panel-size", sizes[i].toFixed(1));
		});

		handles.forEach((handle) => {
			const index = panels.indexOf(handle.previousElementSibling);

			if(index === -1) {
				return;
			}

			const before = sum(sizes.slice(0, index));
			const after = layout.limits.slice(index + 1);
			const limit = layout.limits[index];

			handle.setAttribute("aria-valuenow", String(sizes[index]));
			handle.setAttribute("aria-valuemin", String(round(Math.max(limit.minSize, 100 - before - sum(after.map((entry) => entry.maxSize))))));
			handle.setAttribute("aria-valuemax", String(round(Math.min(limit.maxSize, 100 - before - sum(after.map((entry) => entry.minSize))))));
		});

		if(own.onLayout) {
			own.onLayout(sizes.slice());
		}

		if(own.onLayoutChange) {
			own.onLayoutChange(Object.fromEntries(panels.map((panel, i) => [panel.id, sizes[i]])));
		}
	};

	const resize = (index, delta, from = layout.sizes) => {
		layout.touched = true;
		layout.sizes = shift(from, layout.limits, index, delta);
		apply();
	};

	// Sizes given in px/rem/… resolve against the laid-out group, and again
	// when it resizes (a resized layout keeps its percentages, re-clamped).
	if(measured && typeof ResizeObserver === "function") {
		const observer = new ResizeObserver(() => {
			const axis = axisSize();

			if(axis <= 0) {
				return;
			}

			layout.limits = limitsFor(axis);
			layout.sizes = layout.touched ? layout.sizes.map((size, i) => clampSize(size, layout.limits[i])) : initialLayout(layout.limits);
			apply();
		});

		observer.observe(group);
	}

	handles.forEach((handle) => {
		const index = panels.indexOf(handle.previousElementSibling);

		if(index === -1 || index + 1 >= panels.length) {
			return;
		}

		handle.setAttribute("aria-orientation", horizontal ? "vertical" : "horizontal");
		handle.setAttribute("aria-controls", panels[index].id);

		if(handle.getAttribute("data-disabled") === "true") {
			return;
		}

		handle.style.cursor = horizontal ? "col-resize" : "row-resize";

		handle.addEventListener("pointerenter", () => {
			if(handle.getAttribute("data-resize-handle-state") !== "drag") {
				handle.setAttribute("data-resize-handle-state", "hover");
			}
		});

		handle.addEventListener("pointerleave", () => {
			if(handle.getAttribute("data-resize-handle-state") === "hover") {
				handle.setAttribute("data-resize-handle-state", "inactive");
			}
		});

		handle.addEventListener("pointerdown", (down) => {
			down.preventDefault();

			const length = axisSize();
			const start = horizontal ? down.clientX : down.clientY;
			const startSizes = layout.sizes.slice();
			const drag = { moved: false };

			// react-resizable-panels v4: a press focuses the handle, a finished drag blurs it.
			handle.focus({ preventScroll: true });
			handle.setAttribute("data-resize-handle-state", "drag");
			document.body.style.cursor = handle.style.cursor;

			const onMove = (event) => {
				const position = horizontal ? event.clientX : event.clientY;

				drag.moved = true;

				if(length > 0) {
					resize(index, ((position - start) / length) * 100, startSizes);
				}
			};

			const onUp = () => {
				window.removeEventListener("pointermove", onMove);
				window.removeEventListener("pointerup", onUp);
				document.body.style.cursor = "";
				handle.setAttribute("data-resize-handle-state", "inactive");

				if(drag.moved && document.activeElement === handle) {
					handle.blur();
				}
			};

			window.addEventListener("pointermove", onMove);
			window.addEventListener("pointerup", onUp);
		});

		handle.addEventListener("keydown", (event) => {
			const back = horizontal ? "ArrowLeft" : "ArrowUp";
			const forward = horizontal ? "ArrowRight" : "ArrowDown";
			const moves = {
				[back]: () => -KEYBOARD_STEP,
				[forward]: () => KEYBOARD_STEP,
				Home: () => -100,
				End: () => 100
			};

			if(moves[event.key]) {
				event.preventDefault();
				resize(index, moves[event.key]());
			}
		});
	});

	apply();

	return group;
};
