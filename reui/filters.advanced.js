/**
 * reui/filters.advanced.js — the advanced Filters chrome: a nested builder
 * over the same query tree the chips read. A group is a parenthesised list
 * joined by ONE combinator, so `a AND (b OR c)` is a real tree. Each row is
 * combinator · attribute · condition · value · (grip) · kebab, with one roving
 * tab stop for the whole builder (arrows move between cells, Alt+arrows
 * reorder) and pointer drag-and-drop between rows and groups (Alt copies).
 *
 * Reached through `Filters({ variant: "advanced", advancedMode, … })`.
 *
 * Ported from ReUI (https://reui.io/docs/components/filters, MIT, Keenthemes).
 */

import { el, state, effect, untracked, list, when, onDispose } from "@nemanjan00/qrp";
import { cn } from "../utils/index.js";
import { Button } from "../components/button.js";
import { Input } from "../components/input.js";
import { DropdownMenuSeparator } from "../components/dropdown-menu.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import {
	RefreshCwIcon, CircleAlertIcon, GripVerticalIcon, ChevronDownIcon, EllipsisVerticalIcon, XIcon, PlusIcon, CopyIcon,
	UngroupIcon, Trash2Icon, ListFilterIcon, FolderPlusIcon
} from "../icons/index.js";
import {
	isFilterRule, createFilterRule, findFilterNode, findFilterRule, getFilterField, getFilterOperator, getFilterArity,
	operatorTakesValue, collectFilterIssues, filterIssueLabel, filterCombinatorSlot, isFilterFieldPickable, joinFilterPath,
	isFilterLocked, filterReadOnlyProps, filterControlSizes, FILTER_FIELD_PICKER_CLASS
} from "./filters.core.js";
import {
	filterPopover, popoverContent, focusInto, filterDropdown, FilterFieldPicker, FilterOperatorPopover, FilterValuePopover,
	FilterRuleMenuItems, filterMoveToMenuItems, filterRuleDisplay, renderFilterIcon, menuItem, resolveStoredValues
} from "./filters.chrome.js";

/* -------------------------------------------------------------------------- */
/*                                  Columns                                   */
/* -------------------------------------------------------------------------- */

const CONTENT_COLUMNS = ["combinator", "field", "operator", "value"];
const ACTION_COLUMNS = ["drag", "menu", "add", "remove"];

/** The nearest column in `band` that `available` has; backward wins a tie. */
const nearestColumn = (band, from, available) => {
	const at = band.indexOf(from);

	if(at === -1) {
		return undefined;
	}

	const found = band.map((_, step) => [step === 0 ? undefined : available.get(band[at - step]), available.get(band[at + step])])
		.flat()
		.find(Boolean);

	return found;
};

const CELL_ATTRIBUTE = "data-filter-cell";
const CELL_INPUT_ATTRIBUTE = "data-filter-cell-input";
const ROW_SELECTOR = "[data-slot=\"filter-row\"]";
const DROP_ZONE_SELECTOR = "[data-drop-parent]";
const GROUP_SELECTOR = "[data-slot=\"filter-group\"]";

const CELL_CLASS = cn(
	"w-full min-w-0 justify-between gap-1.5 font-normal",
	"[&>svg]:text-muted-foreground",
	"@max-[7rem]/cell:gap-0 @max-[7rem]/cell:[&>svg]:hidden",
	"@max-[5rem]/cell:[&_span>svg]:hidden"
);
const CELL_INVALID_CLASS = "data-invalid:ring-destructive/40 data-invalid:ring-1";
const COMBINATOR_CLASS = cn("w-16 shrink-0 items-center justify-center", "me-1.5");
const COMBINATOR_TEXT_CLASS = "text-muted-foreground w-full truncate px-1 text-center text-sm";
const ROW_BAND_CLASS = "flex min-w-0 items-center gap-1.5";
const CONTENT_BAND_CLASS = "flex min-w-0 flex-1 items-center gap-1.5";
const CELL_BOX_CLASS = "@container/cell flex min-w-0 shrink grow-0";
const FIELD_CELL_CLASS = "basis-[var(--filter-field-width,11rem)]";
const OPERATOR_CELL_CLASS = "basis-[var(--filter-operator-width,9rem)]";
const VALUE_CELL_CLASS = "basis-[var(--filter-value-width,12rem)]";
const ACTION_BAND_CLASS = "text-muted-foreground flex shrink-0 items-center gap-0.5 pe-1";
const ACTION_CONTROL_CLASS = cn(
	"hover:inset-ring hover:inset-ring-border",
	"data-popup-open:inset-ring data-popup-open:inset-ring-border",
	"data-[state=open]:inset-ring data-[state=open]:inset-ring-border"
);
const FILTER_ROW_GAP_CLASS = "gap-3";
const FILTER_ROW_GAP_CANCEL_CLASS = "-mt-3";
const PANEL_PAD_VAR = "--filter-panel-pad";
const PANEL_GUTTER_CLASS = "px-(--filter-panel-pad)";
const PANEL_CLASS = "flex w-full min-w-0 flex-col gap-2 py-(--filter-panel-pad)";
const GROUP_CARD_CLASS = cn(
	"bg-muted/40 min-w-0 flex-1 rounded-md",
	"inset-ring inset-ring-border",
	"ps-2 pe-0",
	"data-invalid:inset-ring-destructive/50",
	"data-drop-into:bg-muted/60",
	"data-drop-into:outline-1 data-drop-into:outline-solid",
	"data-drop-into:outline-border data-drop-into:-outline-offset-2"
);
const TRACK_CONTAINER_CLASS = "@container/track";
const GROUP_COMBINATOR_WRAP_CLASS = "@max-[26rem]/track:w-full";
const GROUP_COMBINATOR_WRAPPED_CLASS = "@max-[26rem]/track:w-16";
const DROP_SLOT_INDICATOR = cn(
	"relative rounded-md",
	"data-dragging:opacity-60",
	"data-drop-edge:after:absolute",
	"data-drop-edge:after:start-0 data-drop-edge:after:end-1",
	"data-drop-edge:after:h-0.5 data-drop-edge:after:rounded-full",
	"data-drop-edge:after:bg-primary",
	"data-drop-edge:after:z-10",
	"data-[drop-edge=before]:after:bottom-full",
	"data-[drop-edge=before]:after:mb-[5px]",
	"data-[drop-edge=after]:after:top-full",
	"data-[drop-edge=after]:after:mt-[5px]"
);
const FOOTER_DROP_CLASS = cn(
	"data-drop-into:after:absolute",
	"data-drop-into:after:start-(--filter-panel-pad)",
	"data-drop-into:after:end-[calc(var(--filter-panel-pad)+4px)]",
	"data-drop-into:after:top-0 data-drop-into:after:h-0.5",
	"data-drop-into:after:rounded-full data-drop-into:after:bg-primary"
);

/** The cells a row owns ITSELF, not those of rows nested inside it. */
const ownCells = (row) => Array.from(row.querySelectorAll(`[${CELL_ATTRIBUTE}]`))
	.filter((cell) => cell.closest(ROW_SELECTOR) === row);

/** Whether dragging this node could change the tree at all. */
const canFilterNodeMove = (query, parentId) => parentId !== query.id || query.rules.length > 1;

/** Free text and numbers with one value are typed in the row itself. */
const usesInlineTextEditor = (field, operator, hasCustomDisplay) => {
	if(field.editor || field.options || field.loadOptions) {
		return false;
	}

	if(field.renderValue || field.valueText || hasCustomDisplay) {
		return false;
	}

	const type = field.type || "text";

	return (type === "text" || type === "number") && getFilterArity(operator) === "one";
};

/** The last value a thunk produced that was not null, so a row being removed keeps rendering. */
const lastKnown = (read) => {
	let last = null;

	return () => {
		const next = read();

		if(next) {
			last = next;
		}

		return last;
	};
};

/* -------------------------------------------------------------------------- */
/*                                Drag and drop                               */
/* -------------------------------------------------------------------------- */

const DND = { moveDistancePx: 5, touchDelayMs: 250, touchTolerancePx: 5, autoScrollEdgePx: 40, autoScrollMaxStepPx: 12 };
const ROW_SEAM_PX = 6;

const contains = (box, x, y, grow = 0) => x >= box.left && x <= box.right && y >= box.top - grow && y <= box.bottom + grow;

/** Where a pointer lands: an explicit zone (deepest wins), else the before/after edge of the deepest row. */
const resolveDrop = (zones, rows, x, y) => {
	const deepest = (list, grow) => list.filter((box) => contains(box, x, y, grow))
		.reduce((best, box) => (!best || box.depth > best.depth ? box : best), null);
	const zone = deepest(zones, 0);

	if(zone) {
		return { target: zone, edge: null };
	}

	const row = deepest(rows, ROW_SEAM_PX);

	if(!row) {
		return null;
	}

	const after = y > row.top + (row.bottom - row.top) / 2;

	return { target: Object.assign({}, row, { index: row.index + (after ? 1 : 0) }), edge: after ? "after" : "before" };
};

const isDropNoop = (resolution, origin, copy) => {
	if(!resolution || !origin || copy || resolution.target.parentId !== origin.parentId) {
		return false;
	}

	return resolution.target.index === origin.index || resolution.target.index === origin.index + 1;
};

let lastDragEndedAt = 0;
const activeCancels = new Set();
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

const suppressTrailingClick = (event) => {
	window.removeEventListener("click", suppressTrailingClick, true);

	if(now() - lastDragEndedAt < 250) {
		event.stopPropagation();
		event.preventDefault();
	}
};

const snapToPixel = (value) => {
	const dpr = window.devicePixelRatio || 1;

	return Math.round(value * dpr) / dpr;
};

const findScrollParent = (start) => {
	const scrolls = (node) => {
		const style = getComputedStyle(node);

		return /(auto|scroll|overlay)/.test(`${style.overflowY} ${style.overflow}`) && node.scrollHeight > node.clientHeight;
	};
	const walk = (node) => (!node ? null : (scrolls(node) ? node : walk(node.parentElement)));

	return walk(start);
};

const rowDepth = (node, root) => {
	const walk = (current, depth) => (!current || current === root ? depth : walk(current.parentElement, depth + (current.matches(ROW_SELECTOR) ? 1 : 0)));

	return walk(node.parentElement, 0);
};

const measure = (node, root, extra) => {
	const rect = node.getBoundingClientRect();

	return Object.assign({ el: node, top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, depth: rowDepth(node, root) }, extra);
};

const collectSurface = (root, dragged) => {
	const zones = Array.from(root.querySelectorAll(DROP_ZONE_SELECTOR))
		.filter((node) => !dragged.contains(node) && node.dataset.dropParent)
		.map((node) => measure(node, root, { card: node.closest(GROUP_SELECTOR), parentId: node.dataset.dropParent, index: Number(node.dataset.dropIndex || 0) }));
	const rows = Array.from(root.querySelectorAll(ROW_SELECTOR))
		.filter((node) => !(node !== dragged && dragged.contains(node)) && node.dataset.parentId)
		.map((node) => measure(node, root, { card: null, parentId: node.dataset.parentId, index: Number(node.dataset.index || 0) }));
	const viewport = findScrollParent(root);

	return { zones, rows, viewport, viewportRect: viewport ? viewport.getBoundingClientRect() : null, startScrollTop: viewport ? viewport.scrollTop : 0 };
};

const paint = (surface, hit) => {
	surface.zones.forEach((box) => {
		delete box.el.dataset.dropInto;

		if(box.card) {
			delete box.card.dataset.dropInto;
		}
	});
	surface.rows.forEach((box) => {
		delete box.el.dataset.dropEdge;
	});

	if(!hit) {
		return;
	}

	if(hit.edge) {
		hit.target.el.dataset.dropEdge = hit.edge;
		return;
	}

	hit.target.el.dataset.dropInto = "";

	if(hit.target.card) {
		hit.target.card.dataset.dropInto = "";
	}
};

/** A floating copy of the row under the pointer, sanitized: no ids, no tab stops. */
const createCarry = (source, startX, startY, copy) => {
	const rect = source.getBoundingClientRect();
	const carry = el("div", {
		"data-slot": "filters-drag-carry",
		"aria-hidden": "true",
		class: "pointer-events-none fixed top-0 left-0 z-100 opacity-95 will-change-transform data-drop-invalid:ring-destructive/70 data-drop-invalid:ring-2 data-drop-invalid:opacity-60"
	});
	const clone = source.cloneNode(true);
	const strip = (node) => {
		["id", "data-node-id", CELL_ATTRIBUTE, "data-dragging", "data-drop-noop", "data-drop-edge"].forEach((name) => node.removeAttribute(name));

		if(node.dataset.slot === "filter-row") {
			node.removeAttribute("data-slot");
		}

		node.setAttribute("tabindex", "-1");
	};

	strip(clone);
	clone.querySelectorAll("*").forEach(strip);

	if(rect.width > 0) {
		clone.style.width = `${rect.width}px`;
	}

	const clip = el("div", { class: "bg-background overflow-hidden rounded-md" }, clone);

	clip.style.width = rect.width > 0 ? `${rect.width}px` : "";
	clip.style.height = rect.height > 0 ? `${rect.height}px` : "";

	const badge = el("span", {
		"data-slot": "filters-drag-copy",
		class: "bg-primary text-primary-foreground absolute -end-1.5 -top-1.5 flex size-4 items-center justify-center rounded-full text-[10px] leading-none"
	}, "+");

	badge.hidden = !copy;
	carry.style.position = "fixed";
	carry.append(clip, badge);
	document.body.append(carry);

	return { carry, badge, offsetX: startX - rect.left, offsetY: startY - rect.top };
};

/**
 * Arms a drag from a row's grip: pointer events (not HTML5 drag and drop, whose
 * drag image no copy badge can be drawn on), activated after 5px of travel
 * (250ms hold on touch). Escape cancels, Alt copies.
 */
const startDrag = (event, nodeId, options) => {
	const handle = event.currentTarget;
	const root = options.root();
	const source = handle.closest(ROW_SELECTOR);

	if(!root || !source) {
		return;
	}

	const pointerId = event.pointerId;
	const isTouch = event.pointerType === "touch";
	const startX = event.clientX;
	const startY = event.clientY;
	const origin = source.dataset.parentId ? { parentId: source.dataset.parentId, index: Number(source.dataset.index || 0) } : null;
	const drag = { active: false, finished: false, surface: null, hit: null, copy: event.altKey, last: null, touchTimer: null, raf: 0, carry: null, dropState: "none" };

	const positionCarry = (x, y) => {
		if(drag.carry) {
			drag.carry.carry.style.transform = `translate3d(${snapToPixel(x - drag.carry.offsetX)}px, ${snapToPixel(y - drag.carry.offsetY)}px, 0)`;
		}
	};

	const paintCursor = () => {
		if(drag.active) {
			document.body.style.cursor = drag.dropState === "none" ? "no-drop" : (drag.copy ? "copy" : "grabbing");
		}
	};

	const setDropState = (next) => {
		drag.dropState = next;
		source.toggleAttribute("data-drop-noop", next === "noop");

		if(drag.carry) {
			drag.carry.carry.toggleAttribute("data-drop-invalid", next === "none");
		}

		paintCursor();
	};

	const hitTest = (x, y) => {
		if(!drag.surface) {
			return;
		}

		const scrolled = drag.surface.viewport ? drag.surface.viewport.scrollTop : drag.surface.startScrollTop;
		const resolved = resolveDrop(drag.surface.zones, drag.surface.rows, x, y + scrolled - drag.surface.startScrollTop);
		const noop = isDropNoop(resolved, origin, drag.copy);

		drag.hit = noop ? null : resolved;
		paint(drag.surface, drag.hit);
		setDropState(noop ? "noop" : (drag.hit ? "ok" : "none"));
	};

	const setCopy = (next) => {
		if(drag.copy === next) {
			return;
		}

		drag.copy = next;

		if(drag.carry) {
			drag.carry.badge.hidden = !next;
		}

		paintCursor();

		if(drag.last) {
			hitTest(drag.last.clientX, drag.last.clientY);
		}
	};

	const autoScroll = (y) => {
		if(drag.raf) {
			cancelAnimationFrame(drag.raf);
		}

		drag.raf = 0;

		const viewport = drag.surface && drag.surface.viewport;
		const rect = drag.surface && drag.surface.viewportRect;

		if(!viewport || !rect) {
			return;
		}

		const edge = DND.autoScrollEdgePx;
		const step = DND.autoScrollMaxStepPx;
		const nearTop = y >= rect.top && y < rect.top + edge;
		const nearBottom = y <= rect.bottom && y > rect.bottom - edge;
		const delta = (nearTop ? -step * ((rect.top + edge - y) / edge) : 0) + (nearBottom ? step * Math.min(1, (y - (rect.bottom - edge)) / edge) : 0);

		if(delta === 0) {
			return;
		}

		const tick = () => {
			const before = viewport.scrollTop;

			viewport.scrollTop = before + delta;

			if(viewport.scrollTop === before) {
				return;
			}

			if(drag.last) {
				hitTest(drag.last.clientX, drag.last.clientY);
			}

			drag.raf = requestAnimationFrame(tick);
		};

		drag.raf = requestAnimationFrame(tick);
	};

	const onViewportScroll = () => {
		if(drag.active && drag.last) {
			hitTest(drag.last.clientX, drag.last.clientY);
		}
	};

	const listeners = [];
	const listen = (target, type, handler, listenerOptions) => {
		target.addEventListener(type, handler, listenerOptions);
		listeners.push(() => target.removeEventListener(type, handler, listenerOptions));
	};

	const cleanup = () => {
		if(drag.finished) {
			return;
		}

		drag.finished = true;
		activeCancels.delete(cancel);
		listeners.forEach((remove) => remove());
		clearTimeout(drag.touchTimer);

		if(drag.raf) {
			cancelAnimationFrame(drag.raf);
		}

		if(drag.surface) {
			paint(drag.surface, null);
		}

		source.removeAttribute("data-dragging");
		source.removeAttribute("data-drop-noop");

		if(drag.carry) {
			drag.carry.carry.remove();
			drag.carry = null;
		}

		document.body.style.cursor = "";
		document.body.style.userSelect = "";
	};

	const cancel = () => {
		if(drag.active) {
			lastDragEndedAt = now();
		}

		cleanup();
	};

	const activate = () => {
		if(drag.active) {
			return;
		}

		drag.active = true;
		drag.surface = collectSurface(root, source);

		if(drag.surface.viewport) {
			listen(drag.surface.viewport, "scroll", onViewportScroll, { passive: true });
		}

		source.setAttribute("data-dragging", "");
		document.body.style.cursor = drag.copy ? "copy" : "grabbing";
		document.body.style.userSelect = "none";
		drag.carry = createCarry(source, startX, startY, drag.copy);
		positionCarry(startX, startY);
		listen(window, "blur", cancel);
	};

	const onKeyDown = (keyEvent) => {
		if(keyEvent.key === "Escape" && drag.active) {
			keyEvent.stopPropagation();
			keyEvent.preventDefault();
			cancel();
			return;
		}

		if(keyEvent.key === "Alt") {
			setCopy(true);
		}
	};

	const onKeyUp = (keyEvent) => {
		if(keyEvent.key === "Alt") {
			setCopy(false);
		}
	};

	const onPointerMove = (moveEvent) => {
		if(moveEvent.pointerId !== pointerId) {
			return;
		}

		drag.last = moveEvent;

		if(!drag.active) {
			const distance = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);

			if(isTouch) {
				if(distance > DND.touchTolerancePx) {
					cancel();
				}

				return;
			}

			if(distance < DND.moveDistancePx) {
				return;
			}

			activate();
		}

		setCopy(moveEvent.altKey);
		positionCarry(moveEvent.clientX, moveEvent.clientY);
		hitTest(moveEvent.clientX, moveEvent.clientY);
		autoScroll(moveEvent.clientY);
	};

	const onPointerUp = (upEvent) => {
		if(upEvent.pointerId !== pointerId) {
			return;
		}

		const landed = drag.active ? drag.hit : null;
		const wasCopy = drag.copy;

		cleanup();

		if(!drag.active) {
			return;
		}

		lastDragEndedAt = now();
		window.addEventListener("click", suppressTrailingClick, true);

		if(landed) {
			options.onDrop(nodeId, { parentId: landed.target.parentId, index: landed.target.index, copy: wasCopy });
		}
	};

	const onPointerCancel = (cancelEvent) => {
		if(cancelEvent.pointerId === pointerId) {
			cancel();
		}
	};

	listen(window, "pointermove", onPointerMove);
	listen(window, "pointerup", onPointerUp);
	listen(window, "pointercancel", onPointerCancel);
	listen(window, "keydown", onKeyDown, true);
	listen(window, "keyup", onKeyUp, true);
	activeCancels.add(cancel);

	if(isTouch) {
		drag.touchTimer = setTimeout(() => {
			activate();

			if(drag.last) {
				positionCarry(drag.last.clientX, drag.last.clientY);
				hitTest(drag.last.clientX, drag.last.clientY);
			}
		}, DND.touchDelayMs);
	}
};

/* -------------------------------------------------------------------------- */
/*                                Shared cells                                */
/* -------------------------------------------------------------------------- */

/**
 * Everything a row needs from the panel: the context, the drag wiring, the
 * issues it may draw and whether rows reorder.
 * @typedef {object} PanelKit
 */

const sizesOf = (ctx) => filterControlSizes({ size: ctx.size() });
const lockAttrs = (ctx) => filterReadOnlyProps(ctx.flags()) || {};

/** `disabled` + the read-only marks, as reactive el() props. */
const gateProps = (ctx) => ({
	disabled: () => ctx.disabled() || null,
	"aria-disabled": () => lockAttrs(ctx)["aria-disabled"] || null,
	"data-readonly": () => (lockAttrs(ctx)["data-readonly"] === undefined ? null : "")
});

/** What an INVALID cell wears: aria-invalid, data-invalid and the sentence. */
const issueProps = (issue, column) => ({
	"aria-invalid": () => (issue() && issue().column === column ? "true" : null),
	"data-invalid": () => (issue() && issue().column === column ? "" : null),
	"aria-description": () => (issue() && issue().column === column ? issue().text : null)
});

/** The roving cell marks: `data-filter-cell` and the single tab stop. */
const cellProps = (column, active) => ({
	[CELL_ATTRIBUTE]: column,
	tabindex: () => (active() === column ? "0" : "-1")
});

/**
 * Which cell of a row owns the builder's single tab stop: the focused cell's
 * row keeps its segment, an empty store gives it to the first row.
 */
const activeColumn = (ctx, id, columns, isFirstRow) => () => {
	const list = columns();

	if(ctx.focus.id() === id) {
		const segment = ctx.focus.segment();

		return segment && list.includes(segment) ? segment : list[0];
	}

	return ctx.focus.id() === null && isFirstRow() ? list[0] : null;
};

/** The leading and/or slot: Where, the toggle, or an echo of the combinator. */
const CombinatorCell = (ctx, position, active, onFocus, extraClass) => when(() => filterCombinatorSlot(position.index()), (slot) => {
	const word = () => (position.combinator() === "and" ? ctx.labels().and : ctx.labels().or);

	if(slot === "where") {
		return el("span", { class: cn(COMBINATOR_TEXT_CLASS, extraClass) }, () => ctx.labels().where);
	}

	if(slot === "echo") {
		return el("span", { class: cn(COMBINATOR_TEXT_CLASS, extraClass) }, word);
	}

	const name = () => ctx.labels().combinatorLabel(word());

	return Button(Object.assign({
		variant: "outline",
		size: () => sizesOf(ctx).button,
		"aria-label": name,
		title: name,
		class: cn("group/combinator relative w-full min-w-0 justify-center px-1.5 font-normal", extraClass),
		onfocus: onFocus("combinator"),
		onclick: () => ctx.toggleCombinator(position.parentId)
	}, gateProps(ctx), cellProps("combinator", active)),
	el("span", { class: "truncate" }, word),
	el("span", {
		"aria-hidden": "true",
		class: cn(
			"pointer-events-none absolute end-1 opacity-0 transition-opacity",
			"group-hover/combinator:opacity-60",
			"group-focus-visible/combinator:opacity-60",
			"[&_svg]:size-3"
		)
	}, RefreshCwIcon()));
});

/** The error, as a quiet mark the pointer can ask about. */
const RowIssueHint = (message, extraClass) => when(() => message() || null, (text) => Tooltip(
	TooltipTrigger(el("span", {
		"data-slot": "filter-row-issue",
		tabindex: "-1",
		"aria-hidden": "true",
		class: cn("text-destructive flex shrink-0 items-center justify-center [&_svg]:size-3.5", extraClass)
	}, CircleAlertIcon())),
	TooltipContent({ side: "top" }, text)
));

/** The drag handle: what arms the gesture, and where Alt+arrows are described. */
const RowHandle = (ctx, kit, nodeId, active, onFocus) => Button(Object.assign({
	variant: "ghost",
	size: () => sizesOf(ctx).icon,
	"aria-label": () => ctx.labels().reorder,
	"aria-keyshortcuts": "Alt+ArrowUp Alt+ArrowDown",
	"aria-description": () => ctx.labels().reorderHint,
	class: cn("focus-visible:text-foreground cursor-grab touch-none", "active:cursor-grabbing", ACTION_CONTROL_CLASS),
	onfocus: onFocus("drag"),
	onpointerdown: (event) => {
		if(isFilterLocked(ctx.flags()) || event.button !== 0) {
			return;
		}

		startDrag(event, nodeId, kit.drag);
	}
}, gateProps(ctx), cellProps("drag", active)), GripVerticalIcon());

const HOLD_FOCUS = "qs-filters-hold-focus";

/** A kebab: ghost icon button + dropdown, built fresh on each open. */
const RowMenu = (ctx, label, active, onFocus, items) => {
	const trigger = Button(Object.assign({
		variant: "ghost",
		size: () => sizesOf(ctx).icon,
		"aria-label": label,
		class: ACTION_CONTROL_CLASS,
		onfocus: onFocus("menu")
	}, gateProps(ctx), cellProps("menu", active)), EllipsisVerticalIcon());
	const s = state({ open: false });

	trigger.setAttribute("data-slot", "dropdown-menu-trigger");

	return filterDropdown(ctx, {
		open: { get: () => s.open, set: (next) => {
			// The menu takes focus without its trigger ever holding it (a
			// press keeps focus off a Radix menu trigger), and it lives in a
			// portal: tell the panel its own menu holds focus now.
			if(next) {
				trigger.dispatchEvent(new CustomEvent(HOLD_FOCUS, { bubbles: true }));
			}

			s.open = next;
		} },
		trigger,
		dynamic: true,
		items
	});
};

/* -------------------------------------------------------------------------- */
/*                              Inline free text                              */
/* -------------------------------------------------------------------------- */

/** The value cell as a real text box: commits on blur and Enter, Escape reverts. */
const InlineValueCell = (ctx, id, rule, field, issue, active, onFocus) => {
	const locked = () => isFilterLocked(ctx.flags());
	const numeric = () => (field().type || "text") === "number";
	const committed = () => {
		const value = rule().value;

		return value === undefined || value === null ? "" : String(value);
	};
	const s = state({ draft: untracked(committed), seed: untracked(committed) });

	effect(() => {
		const next = committed();

		untracked(() => {
			if(next !== s.seed) {
				s.seed = next;
				s.draft = next;
			}
		});
	});

	const commit = () => {
		const draft = untracked(() => s.draft);

		if(draft === untracked(() => s.seed)) {
			return;
		}

		if(!untracked(numeric)) {
			ctx.updateRule(id, { value: draft });
			return;
		}

		const text = draft.trim();

		if(text === "") {
			ctx.updateRule(id, { value: undefined });
			return;
		}

		const parsed = Number(text);

		if(!Number.isFinite(parsed)) {
			s.draft = untracked(() => s.seed);
			return;
		}

		ctx.updateRule(id, { value: parsed });
	};

	const input = Input(Object.assign({
		"aria-label": () => field().label,
		placeholder: () => field().placeholder || ctx.labels().valuePlaceholder,
		inputmode: () => (numeric() ? "decimal" : null),
		value: () => s.draft,
		class: () => cn("h-full", issue() && issue().text && "pe-7", CELL_INVALID_CLASS),
		readonly: () => (locked() ? "" : null),
		onfocus: onFocus("value"),
		oninput: (event) => {
			s.draft = event.target.value;
		},
		onblur: commit,
		onkeydown: (event) => {
			if(event.key === "Enter" && !event.isComposing) {
				event.preventDefault();
				commit();
				return;
			}

			if(event.key === "Escape" && untracked(() => s.draft) !== untracked(() => s.seed)) {
				event.preventDefault();
				event.stopPropagation();
				s.draft = untracked(() => s.seed);
			}
		}
	}, gateProps(ctx), cellProps("value", active), { [CELL_INPUT_ATTRIBUTE]: "" }, issueProps(issue, "value")));

	// The hand-off the value popover honours, answered by taking the caret.
	effect(() => {
		const auto = ctx.focus.autoOpen() && ctx.focus.id() === id && ctx.focus.segment() === "value";

		if(!auto) {
			return;
		}

		untracked(() => {
			if(!locked()) {
				input.focus();
				input.select();
			}

			ctx.focus.set({ id, segment: "value", autoOpen: false });
		});
	});

	return [
		input,
		RowIssueHint(() => (issue() ? issue().text : ""), "pointer-events-none absolute end-2 top-1/2 -translate-y-1/2 [&>*]:pointer-events-auto")
	];
};

/* -------------------------------------------------------------------------- */
/*                                  Rule row                                  */
/* -------------------------------------------------------------------------- */

/**
 * @typedef {object} RowPosition
 * @property {Function} index () => position among its siblings
 * @property {string} parentId
 * @property {Function} combinator () => "and" | "or"
 * @property {number} depth
 */

const rowAttributes = (id, position) => ({
	"data-slot": "filter-row",
	"data-node-id": id,
	"data-parent-id": position.parentId,
	"data-index": () => String(position.index()),
	"data-depth": String(position.depth)
});

const AdvancedRow = (ctx, kit, id, position) => {
	const rule = lastKnown(() => findFilterRule(ctx.query(), id));
	const field = lastKnown(() => getFilterField(ctx.index(), rule().path));
	const operator = () => getFilterOperator(ctx.resolveOperators(field()), rule().operator);
	const display = () => filterRuleDisplay(ctx, rule(), field(), operator());
	const takesValue = () => Boolean(rule().operator) && operatorTakesValue(operator());
	const inlineValue = () => takesValue() && usesInlineTextEditor(field(), operator(), Boolean(ctx.renderValue()));
	const issue = () => kit.issue(id);
	const pending = () => ctx.rowState.isPending(id);
	const locked = () => isFilterLocked(ctx.flags());
	const slot = () => filterCombinatorSlot(position.index());
	const canMove = () => kit.reorderable && canFilterNodeMove(ctx.query(), position.parentId);
	const columns = () => [
		slot() === "toggle" ? "combinator" : null,
		"field",
		pending() ? null : "operator",
		!pending() && takesValue() ? "value" : null,
		canMove() ? "drag" : null,
		"menu"
	].filter(Boolean);
	const active = activeColumn(ctx, id, columns, () => position.depth === 1 && position.index() === 0);
	const onFocus = (column) => () => ctx.focus.set({ id, segment: column, autoOpen: false });

	effect(() => {
		const current = rule();

		if(current) {
			untracked(() => resolveStoredValues(ctx, field(), current.value === undefined || current.value === null ? [] : [].concat(current.value)));
		}
	});

	/* ------------------------------ field cell ------------------------------ */

	const picker = state({ open: false, path: untracked(() => rule().path.slice(0, -1)), query: "" });
	let handoff = false;

	effect(() => {
		const auto = ctx.focus.autoOpen() && ctx.focus.id() === id && ctx.focus.segment() === "field";

		if(!auto) {
			return;
		}

		untracked(() => {
			if(!picker.open && !locked()) {
				picker.open = true;
			}

			ctx.focus.set({ id, segment: "field", autoOpen: false });
		});
	});

	const fieldTrigger = Button(Object.assign({
		variant: "outline",
		size: () => sizesOf(ctx).button,
		"aria-label": () => display().pathText,
		title: () => (display().pathCollapsed ? null : display().pathText),
		class: CELL_CLASS,
		onfocus: onFocus("field")
	}, gateProps(ctx), cellProps("field", active)),
	el("span", { class: "flex min-w-0 items-center gap-1.5 truncate" },
		() => renderFilterIcon(field().icon),
		el("span", { class: "truncate" }, () => display().pathLabel())),
	ChevronDownIcon());

	fieldTrigger.setAttribute("data-slot", "popover-trigger");

	filterPopover({
		trigger: fieldTrigger,
		open: () => picker.open,
		setOpen: (next) => {
			if(next && locked()) {
				return;
			}

			if(next) {
				handoff = false;
				picker.path = untracked(() => rule().path.slice(0, -1));
				picker.query = "";
			}

			picker.open = next;
		},
		build: () => {
			const panel = FilterFieldPicker(ctx, {
				path: () => picker.path,
				onPathChange: (next) => {
					picker.path = next;
				},
				query: () => picker.query,
				onQueryChange: (text) => {
					picker.query = text;
				},
				onSelect: (path, defaultOperator) => {
					const building = untracked(pending);

					handoff = building;
					picker.open = false;
					ctx.focus.set({ id, segment: building ? "operator" : "field", autoOpen: building });
					ctx.rowState.resolvePending(id);

					if(joinFilterPath(path) === joinFilterPath(untracked(rule).path)) {
						return;
					}

					ctx.updateRule(id, { path, operator: building ? "" : (defaultOperator || ""), value: undefined });
				}
			});

			return popoverContent(cn(FILTER_FIELD_PICKER_CLASS, ctx.fieldPickerClassName()), panel.panel, panel.hidden);
		},
		align: "start",
		onOpened: focusInto,
		restoreFocus: () => !handoff
	});

	/* ---------------------------- condition cell ---------------------------- */

	const operatorCell = () => {
		const trigger = Button(Object.assign({
			variant: "outline",
			size: () => sizesOf(ctx).button,
			title: () => display().operatorLabel,
			class: cn(CELL_CLASS, CELL_INVALID_CLASS, "text-muted-foreground"),
			onfocus: onFocus("operator")
		}, gateProps(ctx), cellProps("operator", active), issueProps(issue, "operator")),
		el("span", { class: "truncate" }, () => display().operatorLabel),
		ChevronDownIcon());

		trigger.setAttribute("data-slot", "popover-trigger");

		return el("div", { class: cn(CELL_BOX_CLASS, OPERATOR_CELL_CLASS) }, FilterOperatorPopover(ctx, { id, rule, field, trigger }));
	};

	/* ------------------------------ value cell ------------------------------ */

	const valuePopover = () => {
		const trigger = Button(Object.assign({
			variant: "outline",
			size: () => sizesOf(ctx).button,
			"aria-label": () => (locked() ? display().valueFullText : display().valueText),
			title: () => display().valueFullText,
			// `py-0`: qrp-shadcdn's (new-york) default button pads `py-2`, so
			// at `h-full` (auto in the stretched row) it grew every value row to
			// 38px; base-vega's has no vertical padding and stays at 36.
			class: () => cn(CELL_CLASS, CELL_INVALID_CLASS, "h-full py-0", display().valueEmpty && "text-muted-foreground"),
			onfocus: onFocus("value")
		}, gateProps(ctx), cellProps("value", active), issueProps(issue, "value")),
		el("span", { class: "min-w-0 flex-1 truncate text-start" }, () => display().valueLabel()),
		RowIssueHint(() => (issue() ? issue().text : "")));

		trigger.setAttribute("data-slot", "popover-trigger");

		return FilterValuePopover(ctx, { id, rule, field, operator, trigger });
	};

	const valueKind = () => {
		if(!takesValue()) {
			return null;
		}

		return inlineValue() ? "inline" : "popover";
	};

	const valueCell = () => el("div", { class: cn(CELL_BOX_CLASS, VALUE_CELL_CLASS, "relative", "self-stretch") },
		when(valueKind, (kind) => (kind === "inline" ? InlineValueCell(ctx, id, rule, field, issue, active, onFocus) : valuePopover())));

	return el("div", Object.assign({
		role: "group",
		"aria-label": () => ctx.labels().rowLabel(`${display().pathText} ${display().operatorLabel}`, position.depth),
		class: cn("group/row", ROW_BAND_CLASS, DROP_SLOT_INDICATOR)
	}, rowAttributes(id, position)),
	el("div", { class: cn(COMBINATOR_CLASS, CELL_BOX_CLASS) }, CombinatorCell(ctx, position, active, onFocus)),
	el("div", { class: CONTENT_BAND_CLASS },
		el("div", { class: cn(CELL_BOX_CLASS, FIELD_CELL_CLASS) }, fieldTrigger),
		when(() => (pending() ? null : "ready"), operatorCell),
		when(() => (pending() ? null : "ready"), valueCell)),
	el("div", { class: ACTION_BAND_CLASS },
		when(() => (canMove() ? "grip" : null), () => RowHandle(ctx, kit, id, active, onFocus)),
		RowMenu(ctx, () => ctx.labels().chipMenu(field().label), active, onFocus, () => FilterRuleMenuItems(ctx, id, true))));
};

/** A rule whose field the schema no longer has: shown, and removable. */
const UnknownRow = (ctx, id, position) => {
	const rule = lastKnown(() => findFilterRule(ctx.query(), id));
	const text = () => rule().path.join(ctx.labels().pathSeparator);

	return el("div", Object.assign({
		role: "group",
		"aria-label": () => ctx.labels().rowLabel(text(), position.depth),
		"data-unknown": "",
		class: cn(ROW_BAND_CLASS, DROP_SLOT_INDICATOR)
	}, rowAttributes(id, position)),
	el("span", { class: "text-muted-foreground min-w-0 flex-1 truncate text-sm" }, text),
	el("div", { class: ACTION_BAND_CLASS },
		Button(Object.assign({
			variant: "ghost",
			size: () => sizesOf(ctx).icon,
			"aria-label": () => ctx.labels().remove,
			class: ACTION_CONTROL_CLASS,
			[CELL_ATTRIBUTE]: "remove",
			onclick: () => ctx.removeNode(id)
		}, gateProps(ctx)), XIcon())));
};

/* -------------------------------------------------------------------------- */
/*                                    Group                                   */
/* -------------------------------------------------------------------------- */

/** Appends a condition on the first pickable attribute; returns its id. */
const addFilterRow = (ctx, parentId) => {
	if(isFilterLocked(untracked(ctx.flags))) {
		return null;
	}

	const entry = untracked(ctx.index).all.find((candidate) => isFilterFieldPickable(candidate.field));

	if(!entry) {
		return null;
	}

	const id = ctx.nextId();

	ctx.addRule(createFilterRule({ id, path: entry.path, operator: "" }), parentId);

	return id;
};

const AdvancedGroup = (ctx, kit, id, position) => {
	const group = lastKnown(() => {
		const found = findFilterNode(ctx.query(), id);

		return found && !isFilterRule(found.node) ? found.node : null;
	});
	const issue = () => kit.issue(id);
	const slot = () => filterCombinatorSlot(position.index());
	const canMove = () => kit.reorderable && canFilterNodeMove(ctx.query(), position.parentId);
	const columns = () => [slot() === "toggle" ? "combinator" : null, "add", canMove() ? "drag" : null, "menu"].filter(Boolean);
	const active = activeColumn(ctx, id, columns, () => position.depth === 1 && position.index() === 0);
	const onFocus = (column) => () => ctx.focus.set({ id, segment: column, autoOpen: false });
	const description = () => (group().combinator === "and" ? ctx.labels().groupAll : ctx.labels().groupAny);
	const childIds = () => group().rules.map((node) => node.id);
	const locked = () => isFilterLocked(ctx.flags());

	const addInto = () => {
		const created = addFilterRow(ctx, id);

		if(created) {
			ctx.rowState.markPending(created);
			ctx.focus.set({ id: created, segment: "field", autoOpen: true });
		}
	};

	const menuItems = () => {
		const labels = ctx.labels();

		return [
			menuItem({ disabled: locked(), onSelect: () => ctx.duplicateNode(id) }, CopyIcon({ "aria-hidden": "true" }), labels.duplicate),
			menuItem({ disabled: locked(), onSelect: () => ctx.unwrapGroup(id) }, UngroupIcon({ "aria-hidden": "true" }), labels.ungroup),
			...filterMoveToMenuItems(ctx, id),
			// Base UI writes the orientation on every separator, menus included.
			DropdownMenuSeparator({ "data-orientation": "horizontal" }),
			menuItem({ variant: "destructive", disabled: locked(), onSelect: () => ctx.removeNode(id) }, Trash2Icon({ "aria-hidden": "true" }), labels.removeGroup)
		];
	};

	const children = when(() => (childIds().length === 0 ? "empty" : "rules"), (kind) => {
		if(kind === "empty") {
			return el("p", {
				class: cn(
					"text-foreground/70 rounded-md border border-dashed px-2 py-3",
					"text-center text-xs",
					"data-drop-into:border-primary/60 data-drop-into:bg-primary/5",
					"data-drop-into:text-primary"
				),
				"data-slot": "filter-group-empty",
				"data-drop-parent": id,
				"data-drop-index": "0"
			}, () => ctx.labels().groupPlaceholder);
		}

		return list(childIds, (childId) => childId, (childId) => AdvancedNode(ctx, kit, childId, {
			index: () => childIds().indexOf(childId),
			parentId: id,
			combinator: () => group().combinator,
			depth: position.depth + 1
		}));
	});

	const addButton = Button(Object.assign({
		variant: "outline",
		size: () => sizesOf(ctx).button,
		"aria-label": () => ctx.labels().addToGroup,
		class: cn("min-w-0 shrink font-normal", "overflow-hidden", CELL_INVALID_CLASS),
		onfocus: onFocus("add"),
		onclick: addInto
	}, gateProps(ctx), cellProps("add", active), issueProps(issue, "group")), PlusIcon(), () => ctx.labels().addCondition);

	return el("div", Object.assign({
		role: "group",
		"aria-label": () => ctx.labels().groupLabel(description(), position.depth),
		class: cn("flex flex-wrap items-center gap-1.5", DROP_SLOT_INDICATOR)
	}, rowAttributes(id, position)),
	el("div", { class: cn(COMBINATOR_CLASS, CELL_BOX_CLASS, GROUP_COMBINATOR_WRAP_CLASS) },
		CombinatorCell(ctx, position, active, onFocus, GROUP_COMBINATOR_WRAPPED_CLASS)),
	el("div", {
		"data-slot": "filter-group",
		"data-invalid": () => (issue() ? "" : null),
		class: GROUP_CARD_CLASS
	},
	el("div", { "data-slot": "filter-group-header", class: "flex h-2 items-center", "data-drop-parent": id, "data-drop-index": "0" }),
	el("div", { class: cn(TRACK_CONTAINER_CLASS, "flex flex-col", FILTER_ROW_GAP_CLASS) }, children),
	el("div", {
		"data-slot": "filter-group-footer",
		class: "text-muted-foreground flex flex-nowrap items-center gap-2 pt-2 pb-2",
		"data-drop-parent": id,
		"data-drop-index": () => String(childIds().length)
	},
	addButton,
	el("div", { class: cn("ms-auto", ACTION_BAND_CLASS) },
		when(() => (canMove() ? "grip" : null), () => RowHandle(ctx, kit, id, active, onFocus)),
		RowMenu(ctx, () => ctx.labels().groupMenu, active, onFocus, menuItems)))));
};

/** One node of the tree: a group, a rule, or a rule whose field is gone. */
const AdvancedNode = (ctx, kit, id, position) => when(() => {
	const found = findFilterNode(ctx.query(), id);

	if(!found) {
		return null;
	}

	if(!isFilterRule(found.node)) {
		return "group";
	}

	return getFilterField(ctx.index(), found.node.path) ? "rule" : "unknown";
}, (kind) => {
	if(kind === "group") {
		return AdvancedGroup(ctx, kit, id, position);
	}

	return kind === "rule" ? AdvancedRow(ctx, kit, id, position) : UnknownRow(ctx, id, position);
});

/* -------------------------------------------------------------------------- */
/*                                    Panel                                   */
/* -------------------------------------------------------------------------- */

/** Arrow keys between cells and rows, Home/End, Alt+arrows reorder, Delete removes. */
const panelKeyDown = (ctx, kit, body) => (event) => {
	const cell = event.target.closest ? event.target.closest(`[${CELL_ATTRIBUTE}]`) : null;

	if(!cell || event.target !== cell) {
		return;
	}

	// A menu trigger opens its menu on ArrowDown (Radix), so that one never
	// walks the rows from a kebab; ArrowUp does (see kebabArrowUp).
	if(event.key === "ArrowDown" && !event.altKey && cell.getAttribute("data-slot") === "dropdown-menu-trigger") {
		return;
	}

	const row = cell.closest(ROW_SELECTOR);

	if(!row) {
		return;
	}

	const editing = cell.hasAttribute(CELL_INPUT_ATTRIBUTE);
	const rows = Array.from(body.querySelectorAll(ROW_SELECTOR));
	const cells = ownCells(row);
	const rowIndex = rows.indexOf(row);
	const cellIndex = cells.indexOf(cell);
	const rtl = getComputedStyle(cell).direction === "rtl";
	const forward = rtl ? "ArrowLeft" : "ArrowRight";
	const backward = rtl ? "ArrowRight" : "ArrowLeft";
	const focus = (target) => {
		if(target) {
			event.preventDefault();
			target.focus();
		}
	};
	const from = cell.getAttribute(CELL_ATTRIBUTE);
	const band = CONTENT_COLUMNS.includes(from) ? CONTENT_COLUMNS : ACTION_COLUMNS;
	const bandRows = Array.from(body.querySelectorAll(`[${CELL_ATTRIBUTE}]`))
		.filter((entry) => band.includes(entry.getAttribute(CELL_ATTRIBUTE)))
		.map((entry) => entry.closest(ROW_SELECTOR))
		.filter((owner, at, all) => owner && all.indexOf(owner) === at);
	const bandIndex = bandRows.indexOf(row);
	const focusRow = (step) => {
		const nextRow = bandRows[bandIndex + step];

		if(!nextRow) {
			return;
		}

		const there = ownCells(nextRow);
		const byColumn = new Map(there.map((entry) => [entry.getAttribute(CELL_ATTRIBUTE), entry]));

		focus(nearestColumn(band, from, byColumn) || there[0]);
	};
	const nodeId = row.dataset.nodeId;
	const locked = isFilterLocked(untracked(ctx.flags));

	if(!nodeId) {
		return;
	}

	if(event.altKey && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
		if(locked || !kit.reorderable) {
			return;
		}

		event.preventDefault();
		ctx.moveNode(nodeId, event.key === "ArrowDown" ? 1 : -1);
		return;
	}

	if(event.key === "ArrowDown" || event.key === "ArrowUp") {
		focusRow(event.key === "ArrowDown" ? 1 : -1);
		return;
	}

	if(editing) {
		return;
	}

	if(event.key === forward || event.key === backward) {
		focus(cells[cellIndex + (event.key === forward ? 1 : -1)]);
		return;
	}

	if(event.key === "Home") {
		focus(event.ctrlKey ? ownCells(rows[0])[0] : cells[0]);
		return;
	}

	if(event.key === "End") {
		const scope = event.ctrlKey ? ownCells(rows[rows.length - 1]) : cells;

		focus(scope[scope.length - 1]);
		return;
	}

	if((event.key === "Backspace" || event.key === "Delete") && !locked) {
		event.preventDefault();
		ctx.removeNode(nodeId);
		requestAnimationFrame(() => {
			const remaining = Array.from(body.querySelectorAll(ROW_SELECTOR));
			const target = remaining[Math.min(rowIndex, remaining.length - 1)];
			const first = target ? ownCells(target)[0] : null;

			if(first) {
				first.focus();
			}
		});
	}
};

/**
 * The builder panel: the tree, the footer (Add filter, Add group, Clear all)
 * and the live region. Draws no border, background or radius of its own.
 *
 * @param {object} ctx the Filters context
 * @param {object} options `{ mode: "popover"|"inline", reorderable, renderEmpty, className }`
 */
export const FiltersAdvancedPanel = (ctx, options = {}) => {
	const mode = options.mode || "popover";
	const reorderable = Boolean(options.reorderable);
	let panel = null;
	let body = null;
	let addRowButton = null;
	let heldFocus = false;

	/* ------------------------------ validation ------------------------------ */

	const arityOf = (rule) => {
		const field = getFilterField(ctx.index(), rule.path);

		return field ? getFilterArity(getFilterOperator(ctx.resolveOperators(field), rule.operator)) : null;
	};
	const validateOf = (rule) => {
		const field = getFilterField(ctx.index(), rule.path);
		const operator = field && field.validate ? getFilterOperator(ctx.resolveOperators(field), rule.operator) : null;

		if(!operator) {
			return null;
		}

		const values = rule.value === undefined || rule.value === null ? [] : [].concat(rule.value);

		return field.validate({ value: rule.value, values, field, operator, arity: getFilterArity(operator) || "one", rule, labels: ctx.labels() });
	};
	const issues = () => collectFilterIssues(ctx.query(), arityOf, validateOf);
	// Only a validator's verdict on a value committed once is drawn: the
	// built-in reasons describe a row as half built, the happy path.
	const visibleIssues = () => new Map(issues()
		.filter((issue) => issue.reason === "custom" && ctx.rowState.has(issue.nodeId))
		.map((issue) => [issue.nodeId, Object.assign({}, issue, { text: filterIssueLabel(issue, ctx.labels()) })]));
	let issueCount = { count: untracked(() => visibleIssues().size), seq: untracked(ctx.announcementSeq) };

	effect(() => {
		const count = visibleIssues().size;
		const seq = ctx.announcementSeq();

		untracked(() => {
			const before = issueCount;

			issueCount = { count, seq };

			if(seq === before.seq && count > before.count) {
				ctx.announce(ctx.labels().issueSummary(count));
			}
		});
	});

	const kit = {
		reorderable,
		issue: (id) => visibleIssues().get(id),
		drag: {
			root: () => (body ? body.parentElement : null),
			onDrop: (nodeId, drop) => {
				if(drop.copy) {
					ctx.copyNodeTo(nodeId, drop.parentId, drop.index);
				} else {
					ctx.moveNodeTo(nodeId, drop.parentId, drop.index);
				}
			}
		}
	};

	onDispose(() => [...activeCancels].forEach((cancel) => cancel()));

	/* ---------------------------- focus recovery ---------------------------- */

	// Put focus back after a mutation destroyed the control holding it (a
	// menu restores focus to a trigger the action unmounted).
	const restoreFocus = () => {
		if(ctx.focus.autoOpen() || !heldFocus || !panel || !panel.isConnected) {
			return;
		}

		const activeElement = document.activeElement;

		if(activeElement && activeElement !== document.body) {
			return;
		}

		const rows = body ? Array.from(body.querySelectorAll(ROW_SELECTOR)) : [];
		const focusId = ctx.focus.id();
		const segment = ctx.focus.segment();
		const row = focusId ? rows.find((candidate) => candidate.dataset.nodeId === focusId) : undefined;
		const cells = row ? ownCells(row) : [];
		const target = cells.find((entry) => entry.getAttribute(CELL_ATTRIBUTE) === segment) || cells[0] ||
			(rows[0] ? ownCells(rows[0])[0] : undefined) || addRowButton;

		if(target) {
			target.focus();
		}
	};

	effect(() => {
		ctx.query();
		ctx.announcementSeq();

		if(typeof requestAnimationFrame === "function") {
			requestAnimationFrame(() => untracked(restoreFocus));
		}
	});

	/* -------------------------------- adding -------------------------------- */

	const addRow = () => {
		const id = addFilterRow(ctx);

		if(id) {
			ctx.rowState.markPending(id);
			ctx.focus.set({ id, segment: "field", autoOpen: true });
		}
	};

	const addGroup = () => {
		const id = ctx.addGroup();

		if(id) {
			ctx.focus.set({ id, segment: "add", autoOpen: false });
		}
	};

	/* -------------------------------- render -------------------------------- */

	const rootIds = () => ctx.query().rules.map((node) => node.id);

	const tree = () => {
		body = el("div", {
			"data-slot": "filters-advanced-body",
			class: cn(TRACK_CONTAINER_CLASS, "flex min-w-0 flex-col", FILTER_ROW_GAP_CLASS, PANEL_GUTTER_CLASS)
		}, list(rootIds, (id) => id, (id) => AdvancedNode(ctx, kit, id, {
			index: () => rootIds().indexOf(id),
			parentId: untracked(ctx.query).id,
			combinator: () => ctx.query().combinator,
			depth: 1
		})));
		const onKeyDown = panelKeyDown(ctx, kit, body);

		body.addEventListener("keydown", onKeyDown);
		// Radix's DropdownMenuTrigger opens on ArrowDown only; the stock menu
		// trigger also opens on ArrowUp. Caught before it, ArrowUp on a kebab
		// walks the rows like on any other cell.
		body.addEventListener("keydown", (event) => {
			const target = event.target;

			if(event.key === "ArrowUp" && !event.altKey && target.getAttribute && target.getAttribute("data-slot") === "dropdown-menu-trigger" && target.hasAttribute(CELL_ATTRIBUTE)) {
				event.stopPropagation();
				onKeyDown(event);
			}
		}, true);

		return body;
	};

	const renderEmpty = options.renderEmpty || ctx.renderEmpty();
	const empty = () => {
		if(renderEmpty) {
			return renderEmpty({ labels: ctx.labels(), readOnly: Boolean(ctx.readOnly()), mode, addFilter: addRow, addGroup });
		}

		return el("div", {
			"data-slot": "filters-advanced-empty",
			class: cn("flex flex-col items-center justify-center gap-1 py-8 text-center", PANEL_GUTTER_CLASS)
		},
		el("span", {
			"aria-hidden": "true",
			class: "bg-muted text-muted-foreground mb-1 flex size-9 items-center justify-center rounded-full [&_svg]:size-4"
		}, ListFilterIcon()),
		el("p", { class: "text-sm font-medium" }, () => ctx.labels().builderEmpty),
		when(() => (ctx.readOnly() ? null : "hint"), () => el("p", { class: "text-muted-foreground text-xs" }, () => ctx.labels().builderEmptyHint)));
	};

	const footerButton = (props, ...children) => {
		const button = Button(Object.assign({ variant: "outline", size: () => sizesOf(ctx).button, class: "shrink-0 font-normal" }, gateProps(ctx), props), ...children);

		return button;
	};

	addRowButton = footerButton({ onclick: addRow }, PlusIcon(), () => ctx.labels().addCondition);

	const hasRules = () => ctx.query().rules.length > 0;

	panel = el("div", {
		role: "group",
		"aria-label": () => ctx.labels().advancedFilter,
		"aria-description": () => (ctx.readOnly()
			? `${ctx.labels().countAnnouncement(ctx.ruleCount())} ${ctx.labels().readOnly}`
			: ctx.labels().countAnnouncement(ctx.ruleCount())),
		"data-slot": "filters-advanced",
		"data-readonly": () => (ctx.readOnly() ? "true" : null),
		style: `${PANEL_PAD_VAR}: ${mode === "inline" ? "0px" : "0.75rem"}`,
		class: cn(PANEL_CLASS, options.className),
		onfocusin: () => {
			heldFocus = true;
		},
		[`on${HOLD_FOCUS}`]: () => {
			heldFocus = true;
		},
		onfocusout: (event) => {
			const next = event.relatedTarget;

			// Focus moving into a popup of the panel's own still counts as held.
			if(next && !(next.closest && next.closest("[data-slot=dropdown-menu-content],[data-slot=popover-content]"))) {
				heldFocus = panel.contains(next);
			}
		}
	},
	when(() => (ctx.readOnly() ? "readonly" : null), () => el("p", {
		"data-slot": "filters-readonly",
		class: cn("text-muted-foreground text-xs", PANEL_GUTTER_CLASS)
	}, () => ctx.labels().readOnly)),
	when(() => (hasRules() ? "tree" : "empty"), (kind) => (kind === "tree" ? tree() : empty())),
	el("div", {
		"data-slot": "filters-advanced-footer",
		"data-drop-parent": () => ctx.query().id,
		"data-drop-index": () => String(ctx.query().rules.length),
		class: () => cn(
			"relative flex flex-wrap items-center gap-2",
			PANEL_GUTTER_CLASS,
			"pe-[calc(var(--filter-panel-pad)+4px)]",
			FOOTER_DROP_CLASS,
			hasRules() && cn(FILTER_ROW_GAP_CANCEL_CLASS, "pt-5")
		)
	},
	addRowButton,
	footerButton({ onclick: addGroup }, FolderPlusIcon(), () => ctx.labels().addConditionGroup),
	when(() => (ctx.ruleCount() > 0 ? "clear" : null), () => Button(Object.assign({
		variant: "ghost",
		size: () => sizesOf(ctx).button,
		class: "text-muted-foreground hover:text-foreground ms-auto shrink-0",
		onclick: () => ctx.clearQuery()
	}, gateProps(ctx)), () => ctx.labels().clearAll))),
	el("div", { "aria-live": "polite", role: "status", class: "sr-only" },
		when(() => ctx.announcementSeq() + 1, () => el("span", {}, untracked(() => ctx.announcement())))));

	return panel;
};

/* -------------------------------------------------------------------------- */
/*                                    Root                                    */
/* -------------------------------------------------------------------------- */

/**
 * The advanced chrome: the panel inline, or hung off an "Advanced filter"
 * trigger (with the rule count) in a popover.
 *
 * @param {object} ctx the Filters context
 * @param {object} options `{ mode, trigger, reorderable, align, className }`
 */
export const FiltersAdvanced = (ctx, options = {}) => {
	const mode = options.mode || "popover";

	if(mode === "inline") {
		return FiltersAdvancedPanel(ctx, { mode: "inline", reorderable: options.reorderable, className: options.className });
	}

	const s = state({ open: false });
	const count = () => ctx.ruleCount();
	const trigger = options.trigger ? renderFilterIcon(options.trigger) : Button({
		variant: "outline",
		size: () => sizesOf(ctx).button,
		"aria-label": () => (count() > 0 ? `${ctx.labels().advancedFilter}, ${ctx.labels().countAnnouncement(count())}` : null)
	},
	ListFilterIcon(),
	() => ctx.labels().advancedFilter,
	when(() => (count() > 0 ? "count" : null), () => el("span", {
		"aria-hidden": "true",
		class: "bg-muted text-muted-foreground rounded-sm px-1.5 text-xs tabular-nums"
	}, () => String(count()))));

	trigger.setAttribute("data-slot", "popover-trigger");

	effect(() => {
		const disabled = ctx.disabled();

		untracked(() => trigger.toggleAttribute("disabled", Boolean(disabled)));
	});

	return filterPopover({
		trigger,
		open: () => s.open,
		setOpen: (next) => {
			s.open = next;
		},
		build: () => {
			const content = popoverContent(cn("w-[42rem] max-w-[95vw] p-0", options.className),
				FiltersAdvancedPanel(ctx, { mode: "popover", reorderable: options.reorderable }));

			content.setAttribute("aria-label", ctx.labels().advancedFilter);

			return content;
		},
		align: options.align || "start",
		// Base UI's initial focus: the first tabbable element, which is the
		// builder's single tab stop when there are rows.
		onOpened: (content) => {
			const first = Array.from(content.querySelectorAll("button, input, textarea, select, a[href], [tabindex]"))
				.find((node) => node.tabIndex >= 0 && !node.disabled && node.getAttribute("tabindex") !== "-1");

			(first || content).focus({ preventScroll: true });
		}
	});
};
