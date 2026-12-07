/**
 * reui/gantt.dnd.js — the Gantt's pointer gestures: move and resize a bar,
 * drag-create a slot. Pointer events on the window, the axis measured once at
 * activation, snapped proposals pushed through the engine's drag state and
 * committed through `onEventUpdate` on release. Escape, blur and view teardown
 * cancel and revert.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { untracked } from "@nemanjan00/qrp";
import { addDays, differenceInCalendarDays } from "date-fns";
import { resolveScheduleMode } from "./gantt.core.js";
import { findResource, snapMinutes, toZoned, zonedStartOfDay } from "./gantt.lib.js";

/**
 * Activation policy: mouse moves 5px before a drag starts (below = click),
 * create 4px; touch long-press 250ms with 5px tolerance.
 */
export const GANTT_ACTIVATION = Object.freeze({
	moveDistancePx: 5,
	createDistancePx: 4,
	touchDelayMs: 250,
	touchTolerancePx: 5
});

const DAY_MIN = 24 * 60;
const AUTO_SCROLL_EDGE_PX = 24;
const AUTO_SCROLL_MAX_SPEED = 14;

/** Pointer x (viewport px) to minutes from the range start, clamped to the track. */
const surfaceMinutesAt = (tl, x) => {
	const clamped = Math.min(Math.max(x, tl.rect.left), tl.rect.right);
	const traveled = tl.isRtl ? tl.rect.right - clamped : clamped - tl.rect.left;

	return (traveled / tl.rect.width) * ((tl.rangeEnd - tl.rangeStart) / 60000);
};

const gestureClock = { endedAt: 0 };

/** True right after a gesture ended, so the click it causes can be ignored. */
export const wasRecentDrag = () => performance.now() - gestureClock.endedAt < 250;

/** Mark a non-dnd gesture (a timeline pan) so the click it ends is ignored. */
export const markGestureEnd = () => {
	gestureClock.endedAt = performance.now();
};

const activeGestureCancels = new Set();

/** Cancel (and fully revert) every in-flight gantt pointer gesture. */
export const cancelActiveGanttGestures = () => {
	Array.from(activeGestureCancels).forEach((cancel) => cancel());
};

/** Snap a translate offset to the device pixel grid (crisp text on the overlay layer). */
const snapToPixel = (value) => {
	const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

	return Math.round(value * dpr) / dpr;
};

const collectSurface = (root) => {
	const axis = root ? root.querySelector("[data-gantt-axis]") : null;

	if(!axis) {
		return null;
	}

	return {
		rect: axis.getBoundingClientRect(),
		rangeStart: Number(axis.dataset.ganttRangeStart),
		rangeEnd: Number(axis.dataset.ganttRangeEnd),
		snapMin: Number(axis.dataset.ganttSnap) || 15,
		isRtl: getComputedStyle(axis).direction === "rtl",
		rows: Array.from(root.querySelectorAll("[data-gantt-row]"))
			.filter((row) => row.dataset.ganttRowStatic === undefined)
			.map((row) => ({ resourceId: row.dataset.ganttResource || "", rect: row.getBoundingClientRect() }))
	};
};

const adoptRootTypography = (ganttRoot, node) => {
	if(!ganttRoot) {
		return;
	}

	const rootStyle = getComputedStyle(ganttRoot);

	node.style.fontSize = rootStyle.fontSize;
	node.style.lineHeight = rootStyle.lineHeight;
	node.style.fontFamily = rootStyle.fontFamily;
	node.style.letterSpacing = rootStyle.letterSpacing;
	node.style.direction = rootStyle.direction;
};

const neighbourClamp = (kind, occurrence, neighbours, start, end) => {
	const anchorStart = occurrence.start.getTime();
	const anchorEnd = occurrence.end.getTime();
	const floor = neighbours.filter((other) => other.end <= anchorStart).reduce((acc, other) => Math.max(acc, other.end), -Infinity);
	const ceiling = neighbours.filter((other) => other.end > anchorStart && other.start >= anchorEnd).reduce((acc, other) => Math.min(acc, other.start), Infinity);

	if(floor === -Infinity && ceiling === Infinity) {
		return { start, end };
	}

	const from = start.getTime();
	const to = end.getTime();

	if(kind === "resize-start") {
		return { start: new Date(Math.min(Math.max(from, floor), to)), end };
	}

	if(kind === "resize-end") {
		return { start, end: new Date(Math.max(Math.min(to, ceiling), from)) };
	}

	// a move keeps its duration and parks against whichever edge it meets
	const duration = to - from;
	const afterFloor = from < floor ? floor : from;
	const afterCeiling = afterFloor + duration > ceiling ? ceiling - duration : afterFloor;
	const parked = afterCeiling < floor ? floor : afterCeiling;

	return { start: new Date(parked), end: new Date(parked + duration) };
};

const createMoveClone = (occurrence, sizes, ganttRoot) => {
	const color = occurrence.event.color || "var(--color-primary)";
	const overlay = document.createElement("div");

	overlay.setAttribute("data-slot", "gantt-drag-overlay");
	overlay.className = "pointer-events-none fixed top-0 left-0 z-100 flex items-center gap-2 will-change-transform";
	adoptRootTypography(ganttRoot, overlay);
	overlay.style.height = `${sizes.height}px`;

	const barEl = document.createElement("div");

	if(occurrence.end.getTime() === occurrence.start.getTime()) {
		barEl.className = "flex shrink-0 items-center justify-center";
		barEl.style.width = `${sizes.width}px`;
		barEl.style.height = "100%";

		const diamond = document.createElement("span");

		diamond.className = "rotate-45 rounded-[2px] shadow-lg";
		diamond.style.width = "10px";
		diamond.style.height = "10px";
		diamond.style.background = `color-mix(in oklab, ${color} 80%, var(--color-background))`;
		diamond.style.border = `1px solid ${color}`;
		barEl.appendChild(diamond);
	} else {
		barEl.className = "shrink-0 rounded-sm shadow-lg";
		barEl.style.width = `${sizes.width}px`;
		barEl.style.height = "100%";
		barEl.style.background = `color-mix(in oklab, ${color} 22%, var(--color-background))`;
		barEl.style.outline = `1px solid color-mix(in oklab, ${color} 55%, transparent)`;
	}

	overlay.appendChild(barEl);

	const label = document.createElement("span");

	label.className = "text-foreground truncate font-medium whitespace-nowrap";
	label.textContent = occurrence.event.title;
	overlay.appendChild(label);
	document.body.appendChild(overlay);

	return overlay;
};

const createResizeIndicator = (occurrence, barHeight, ganttRoot) => {
	const color = occurrence.event.color || "var(--color-primary)";
	const overlay = document.createElement("div");

	overlay.setAttribute("data-slot", "gantt-resize-indicator");
	overlay.className = "pointer-events-none fixed top-0 left-0 z-100 will-change-transform";
	adoptRootTypography(ganttRoot, overlay);
	overlay.style.height = `${barHeight}px`;

	const line = document.createElement("div");

	line.className = "h-full w-0.5 -translate-x-1/2 rounded-full";
	line.style.background = color;
	overlay.appendChild(line);

	const chip = document.createElement("div");

	chip.className = "bg-foreground text-background absolute bottom-full left-0 mb-1.5 flex -translate-x-1/2 items-center gap-1.5 rounded-md px-2 py-1 font-medium whitespace-nowrap";

	const range = document.createElement("span");
	const dot = document.createElement("span");
	const duration = document.createElement("span");
	const arrow = document.createElement("span");

	dot.className = "bg-background/40 size-1 shrink-0 rounded-full";
	dot.setAttribute("aria-hidden", "true");
	arrow.setAttribute("aria-hidden", "true");
	arrow.className = "bg-foreground absolute -bottom-1 left-1/2 size-2.5 -translate-x-1/2 rotate-45 rounded-[2px]";
	chip.append(range, dot, duration, arrow);
	overlay.appendChild(chip);
	document.body.appendChild(overlay);

	return { overlay, line, range, dot, duration };
};

/**
 * Start one pointer gesture.
 *
 * @param {object} config
 * @param {object} config.gantt the instance
 * @param {("move"|"resize-start"|"resize-end"|"create")} config.kind
 * @param {HTMLElement} config.origin the pressed element
 * @param {PointerEvent} config.startEvent
 * @param {object} [config.segment] the bar's segment (move/resize)
 * @param {boolean} [config.customMoveOverlay] consumer renders the move preview
 * @param {boolean} [config.customResizeOverlay] consumer renders the resize indicator
 * @param {string} [config.scheduleMode] view-level cardinality default
 */
const beginGesture = (config) => untracked(() => {
	const { gantt, kind, origin, startEvent, segment, customMoveOverlay, customResizeOverlay } = config;
	const settings = gantt.settings();
	const { internals, api } = gantt;
	const activation = Object.assign({}, GANTT_ACTIVATION, settings.activation);
	const startX = startEvent.clientX;
	const startY = startEvent.clientY;
	const pointerId = startEvent.pointerId;
	const viewRoot = origin.closest("[data-slot=gantt-view]");
	const ganttRoot = origin.closest("[data-slot=gantt]");
	const announcer = ganttRoot ? ganttRoot.querySelector("[data-slot=gantt-announcer]") : null;
	const isTouch = startEvent.pointerType === "touch";
	const occurrence = segment ? segment.occurrence : null;
	const nodeId = occurrence ? occurrence.event.resourceId : undefined;
	const nodeMode = resolveScheduleMode(nodeId === undefined ? null : findResource(settings.resources, nodeId), config.scheduleMode);
	const overlapPolicy = nodeMode === "single" ? "reject" : settings.overlap;
	const g = {
		// resize activates immediately on precise pointers; touch waits for the long-press
		active: kind.startsWith("resize") && !isTouch,
		surface: null,
		lastProposalKey: "",
		touchTimer: null,
		lastPointer: startEvent,
		neighbours: null,
		overlapRejected: false,
		grabOffsetMin: 0,
		grabOffsetPx: 0,
		overlay: null,
		resize: null,
		barTop: 0,
		barWidth: 0,
		barHeight: 0,
		autoScrollRaf: 0,
		finished: false
	};

	g.surface = g.active ? collectSurface(viewRoot) : null;

	const getNeighbours = () => {
		if(!g.neighbours) {
			g.neighbours = !occurrence || nodeId === undefined || overlapPolicy === "allow"
				? []
				: api.getOccurrences()
					.filter((other) => other.event.resourceId === nodeId && other.key !== occurrence.key)
					.map((other) => ({ start: other.start.getTime(), end: other.end.getTime() }));
		}

		return g.neighbours;
	};
	const overlapsNeighbour = (start, end) => getNeighbours().some((other) => other.start < end.getTime() && other.end > start.getTime());
	const clampToNeighbours = (start, end) => (overlapPolicy !== "clamp" || !occurrence
		? { start, end }
		: neighbourClamp(kind, occurrence, getNeighbours(), start, end));

	const positionOverlay = (e) => {
		if(!g.overlay && customMoveOverlay && g.active && kind === "move") {
			g.overlay = document.querySelector("[data-slot=gantt-drag-overlay][data-custom]");

			if(g.overlay) {
				g.overlay.style.visibility = "visible";
			}
		}

		if(g.overlay) {
			g.overlay.style.transform = `translate3d(${snapToPixel(e.clientX - g.grabOffsetPx)}px, ${snapToPixel(g.barTop)}px, 0)`;
		}
	};

	const positionResizeOverlay = (e) => {
		const node = g.resize ? g.resize.overlay : (customResizeOverlay && kind.startsWith("resize") ? document.querySelector("[data-slot=gantt-resize-indicator][data-custom]") : null);

		if(!node || !g.surface) {
			return;
		}

		if(!g.resize) {
			node.style.visibility = "visible";
		}

		const x = Math.min(Math.max(e.clientX, g.surface.rect.left), g.surface.rect.right);

		node.style.transform = `translate3d(${snapToPixel(x)}px, ${snapToPixel(g.barTop)}px, 0)`;
	};

	const writeResizeChip = (start, end, allDay) => {
		if(!g.resize) {
			return;
		}

		g.resize.range.textContent = settings.i18n.functions.formatEventTime(toZoned(start, settings.timeZone), toZoned(end, settings.timeZone), allDay || false, settings.locale);

		const days = Math.round((end.getTime() - start.getTime()) / 86400000);
		const showDays = days >= 1;

		g.resize.dot.style.display = showDays ? "" : "none";
		g.resize.duration.style.display = showDays ? "" : "none";

		if(showDays) {
			g.resize.duration.textContent = settings.i18n.labels.durationDays(days);
		}
	};

	const createResizeOverlay = () => {
		if(!kind.startsWith("resize") || !occurrence || g.resize) {
			return;
		}

		const barEl = origin.closest("[data-slot=gantt-bar]");
		const rect = (barEl || origin).getBoundingClientRect();

		g.barTop = rect.top;
		g.barHeight = rect.height;

		if(customResizeOverlay) {
			return;
		}

		g.resize = createResizeIndicator(occurrence, g.barHeight, ganttRoot);
		writeResizeChip(occurrence.start, occurrence.end, occurrence.allDay);
		positionResizeOverlay(startEvent);
	};

	if(g.active) {
		createResizeOverlay();
	}

	const activationDistance = kind === "create" ? activation.createDistancePx : activation.moveDistancePx;
	const gestureCursor = kind.startsWith("resize") ? "ew-resize" : "grabbing";
	const setBodyDragging = (on, invalid) => {
		document.body.classList.toggle("gantt-dragging", on);

		if(on) {
			document.body.style.cursor = invalid ? "not-allowed" : gestureCursor;
		} else {
			document.body.style.cursor = "";
			document.body.style.removeProperty("-webkit-user-select");
		}

		document.body.style.userSelect = on ? "none" : "";
	};

	const activate = () => {
		if(g.active) {
			return;
		}

		g.active = true;
		g.surface = collectSurface(viewRoot);
		createResizeOverlay();

		if(kind === "move" && occurrence && g.surface) {
			const pointerMin = surfaceMinutesAt(g.surface, startX);
			const occStartMin = (occurrence.start.getTime() - g.surface.rangeStart) / 60000;
			const rect = origin.getBoundingClientRect();

			g.grabOffsetMin = pointerMin - occStartMin;
			g.barTop = rect.top;
			g.barWidth = rect.width;
			g.barHeight = rect.height;
			g.grabOffsetPx = startX - rect.left;

			if(!customMoveOverlay && g.barWidth > 0) {
				g.overlay = createMoveClone(occurrence, { width: g.barWidth, height: g.barHeight }, ganttRoot);
				positionOverlay(g.lastPointer);
			}
		}

		setBodyDragging(true, false);
	};

	const snapAt = (tl, minutes) => {
		if(tl.snapMin < DAY_MIN) {
			return snapMinutes(minutes, tl.snapMin);
		}

		// day grids snap to real zoned midnights
		const ms = tl.rangeStart + minutes * 60000;
		const dayStart = zonedStartOfDay(new Date(ms), settings.timeZone);
		const dayEnd = zonedStartOfDay(addDays(toZoned(new Date(ms), settings.timeZone), 1), settings.timeZone);
		const snapped = ms - dayStart.getTime() < dayEnd.getTime() - ms ? dayStart : dayEnd;

		return (snapped.getTime() - tl.rangeStart) / 60000;
	};

	const rowAt = (tl, y) => tl.rows.find((row) => y >= row.rect.top && y < row.rect.bottom) ||
		tl.rows.reduce((best, row) => (best && Math.abs(y - (row.rect.top + row.rect.height / 2)) >= Math.abs(y - (best.rect.top + best.rect.height / 2)) ? best : row), tl.rows[0]);

	const midnightAligned = (d) => zonedStartOfDay(d, settings.timeZone).getTime() === d.getTime();

	const moveProposal = (tl, at, e) => {
		const start = at(snapAt(tl, surfaceMinutesAt(tl, e.clientX) - g.grabOffsetMin));
		const isMilestone = occurrence.end.getTime() === occurrence.start.getTime();
		const dayAligned = tl.snapMin >= DAY_MIN && (occurrence.allDay || (midnightAligned(occurrence.start) && midnightAligned(occurrence.end)));
		const daySpan = () => Math.max(differenceInCalendarDays(toZoned(occurrence.end, settings.timeZone), toZoned(occurrence.start, settings.timeZone)), 1);
		const end = isMilestone
			? start
			: (dayAligned
				? zonedStartOfDay(addDays(toZoned(start, settings.timeZone), daySpan()), settings.timeZone)
				: new Date(start.getTime() + (occurrence.end.getTime() - occurrence.start.getTime())));
		const bounded = clampToNeighbours(start, end);

		return { start: bounded.start, end: bounded.end, allDay: occurrence.allDay, resourceId: occurrence.event.resourceId };
	};

	const resizeProposal = (tl, at, e) => {
		const rangeMinutes = (tl.rangeEnd - tl.rangeStart) / 60000;
		const min = snapAt(tl, surfaceMinutesAt(tl, e.clientX));

		if(kind === "resize-start") {
			const endMin = (occurrence.end.getTime() - tl.rangeStart) / 60000;
			const maxStartMin = tl.snapMin >= DAY_MIN
				? (zonedStartOfDay(midnightAligned(occurrence.end) ? addDays(toZoned(occurrence.end, settings.timeZone), -1) : occurrence.end, settings.timeZone).getTime() - tl.rangeStart) / 60000
				: endMin - tl.snapMin;
			const bounded = clampToNeighbours(at(Math.min(Math.max(min, 0), maxStartMin)), occurrence.end);

			return { start: bounded.start, end: bounded.end, allDay: occurrence.allDay, resourceId: occurrence.event.resourceId };
		}

		const startMin = (occurrence.start.getTime() - tl.rangeStart) / 60000;
		const minEndMin = tl.snapMin >= DAY_MIN
			? (zonedStartOfDay(addDays(toZoned(occurrence.start, settings.timeZone), 1), settings.timeZone).getTime() - tl.rangeStart) / 60000
			: startMin + tl.snapMin;
		const bounded = clampToNeighbours(occurrence.start, at(Math.max(Math.min(min, rangeMinutes), minEndMin)));

		return { start: bounded.start, end: bounded.end, allDay: occurrence.allDay, resourceId: occurrence.event.resourceId };
	};

	const computeProposal = (e) => {
		const tl = g.surface;

		if(!tl) {
			return null;
		}

		const at = (minutes) => new Date(tl.rangeStart + minutes * 60000);

		if(kind === "create") {
			const anchorMin = snapAt(tl, surfaceMinutesAt(tl, startX));
			const curMin = snapAt(tl, surfaceMinutesAt(tl, e.clientX));
			const lo = Math.min(anchorMin, curMin);
			const hi = Math.max(anchorMin, curMin, lo + Math.max(tl.snapMin, settings.slotDuration));
			const row = rowAt(tl, startY);

			return { start: at(lo), end: at(hi), allDay: false, resourceId: row ? row.resourceId : undefined };
		}

		if(!occurrence) {
			return null;
		}

		return kind === "move" ? moveProposal(tl, at, e) : resizeProposal(tl, at, e);
	};

	const sourceOf = () => (kind === "move" ? "drag" : kind);

	const applyProposal = (e) => {
		const proposal = computeProposal(e);

		if(!proposal) {
			return;
		}

		const key = `${proposal.start.getTime()}-${proposal.end.getTime()}-${proposal.allDay}-${proposal.resourceId || ""}`;

		if(key === g.lastProposalKey) {
			return;
		}

		g.lastProposalKey = key;

		if(kind === "create") {
			const draft = Object.assign({}, proposal);

			if(settings.canSelectSlot && !settings.canSelectSlot(draft)) {
				return;
			}

			internals.setSlotDraft(draft);

			return;
		}

		const update = Object.assign({ event: occurrence.event, occurrence }, proposal, { source: sourceOf() });

		g.overlapRejected = overlapPolicy === "reject" && overlapsNeighbour(proposal.start, proposal.end);

		const valid = !g.overlapRejected && (settings.canDropEvent ? settings.canDropEvent(update) : true);

		writeResizeChip(proposal.start, proposal.end, proposal.allDay);

		if(g.resize) {
			g.resize.line.style.background = valid ? (occurrence.event.color || "var(--color-primary)") : "var(--color-destructive)";
		}

		setBodyDragging(true, !valid);
		internals.setDrag({
			kind: kind === "move" ? "move" : kind,
			occurrence,
			proposedStart: proposal.start,
			proposedEnd: proposal.end,
			proposedAllDay: proposal.allDay,
			proposedResourceId: proposal.resourceId,
			valid
		});
	};

	const timelineViewport = viewRoot ? viewRoot.querySelector("[data-slot=gantt-timeline-pane] [data-slot=scroll-area-viewport]") : null;

	const scheduleAutoScroll = () => {
		if(!g.autoScrollRaf) {
			g.autoScrollRaf = requestAnimationFrame(autoScrollTick);
		}
	};

	function autoScrollTick() {
		g.autoScrollRaf = 0;

		if(g.finished || !g.active || !g.surface || !timelineViewport) {
			return;
		}

		const paneRect = timelineViewport.getBoundingClientRect();
		const x = g.lastPointer.clientX;
		const speed = x < paneRect.left + AUTO_SCROLL_EDGE_PX
			? -((paneRect.left + AUTO_SCROLL_EDGE_PX - x) / AUTO_SCROLL_EDGE_PX) * AUTO_SCROLL_MAX_SPEED
			: (x > paneRect.right - AUTO_SCROLL_EDGE_PX ? ((x - (paneRect.right - AUTO_SCROLL_EDGE_PX)) / AUTO_SCROLL_EDGE_PX) * AUTO_SCROLL_MAX_SPEED : 0);

		if(speed === 0) {
			return;
		}

		const before = timelineViewport.scrollLeft;

		timelineViewport.scrollLeft = before + speed;

		if(timelineViewport.scrollLeft === before) {
			return;
		}

		const axis = viewRoot.querySelector("[data-gantt-axis]");

		if(axis) {
			g.surface.rect = axis.getBoundingClientRect();
		}

		applyProposal(g.lastPointer);
		positionResizeOverlay(g.lastPointer);
		scheduleAutoScroll();
	}

	const cleanup = () => {
		if(g.finished) {
			return;
		}

		g.finished = true;
		activeGestureCancels.delete(cancel);

		if(g.autoScrollRaf) {
			cancelAnimationFrame(g.autoScrollRaf);
		}

		try {
			origin.releasePointerCapture(pointerId);
		} catch(error) {
			// capture already released
		}

		window.removeEventListener("pointermove", onPointerMove);
		window.removeEventListener("pointerup", onPointerUp);
		window.removeEventListener("pointercancel", onCancel);
		window.removeEventListener("blur", onWindowBlur);
		window.removeEventListener("keydown", onKeyDown, true);

		if(g.touchTimer) {
			clearTimeout(g.touchTimer);
		}

		if(!customMoveOverlay && g.overlay) {
			g.overlay.remove();
		}

		g.overlay = null;

		if(g.resize) {
			g.resize.overlay.remove();
		}

		g.resize = null;
		setBodyDragging(false, false);
	};

	function cancel() {
		cleanup();

		if(g.active) {
			gestureClock.endedAt = performance.now();
			internals.setDrag(null);
			internals.setSlotDraft(null);
		}
	}

	function onKeyDown(e) {
		if(e.key === "Escape") {
			e.stopPropagation();
			cancel();
		}
	}

	function onWindowBlur() {
		cancel();
	}

	function onPointerMove(e) {
		if(e.pointerId !== pointerId) {
			return;
		}

		g.lastPointer = e;

		if(!g.active) {
			const distance = Math.hypot(e.clientX - startX, e.clientY - startY);

			if(isTouch) {
				if(distance > activation.touchTolerancePx) {
					cancel();
				}

				return;
			}

			if(distance < activationDistance) {
				return;
			}

			activate();
		}

		applyProposal(e);
		positionOverlay(e);
		positionResizeOverlay(e);
		scheduleAutoScroll();
	}

	const commitCreate = () => {
		const draft = gantt.getState().slotDraft;

		internals.setSlotDraft(null);

		if(draft) {
			api.select({ slot: { start: draft.start, end: draft.end, allDay: draft.allDay } });

			if(settings.onSelectSlot) {
				settings.onSelectSlot(draft);
			}
		}
	};

	function onPointerUp(e) {
		if(e.pointerId !== pointerId) {
			return;
		}

		cleanup();

		if(!g.active) {
			return;
		}

		gestureClock.endedAt = performance.now();
		untracked(() => {
			if(kind === "create") {
				commitCreate();

				return;
			}

			const drag = gantt.getState().drag;

			internals.setDrag(null);

			if(!drag || !occurrence || g.overlapRejected || (settings.enforceCanDrop && !drag.valid)) {
				return;
			}

			const unchanged = drag.proposedStart.getTime() === occurrence.start.getTime() &&
				drag.proposedEnd.getTime() === occurrence.end.getTime() &&
				(drag.proposedResourceId === undefined || drag.proposedResourceId === occurrence.event.resourceId);

			if(unchanged) {
				return;
			}

			const committed = internals.applyProposedUpdate({
				event: occurrence.event,
				occurrence,
				start: drag.proposedStart,
				end: drag.proposedEnd,
				allDay: drag.proposedAllDay,
				resourceId: drag.proposedResourceId,
				source: sourceOf()
			});

			if(committed && announcer) {
				announcer.textContent = `${occurrence.event.title}, ${settings.i18n.functions.formatEventTime(toZoned(committed.start, settings.timeZone), toZoned(committed.end, settings.timeZone), committed.allDay, settings.locale)}`;
			}
		});
	}

	function onCancel(e) {
		if(e.pointerId === pointerId) {
			cancel();
		}
	}

	window.addEventListener("pointermove", onPointerMove);
	window.addEventListener("pointerup", onPointerUp);
	window.addEventListener("pointercancel", onCancel);
	window.addEventListener("blur", onWindowBlur);
	window.addEventListener("keydown", onKeyDown, true);
	activeGestureCancels.add(cancel);

	try {
		origin.setPointerCapture(pointerId);
	} catch(error) {
		// capture is an enhancement, never a requirement
	}

	if(isTouch && !g.active) {
		g.touchTimer = setTimeout(() => {
			activate();
			applyProposal(g.lastPointer);
		}, activation.touchDelayMs);
	}
});

/**
 * Per-bar / per-row gesture wiring for one gantt.
 *
 * @param {object} gantt
 * @returns {{beginMove: Function, beginResize: Function, beginCreate: Function, canDrag: Function, canResize: Function}}
 */
export const ganttGestures = (gantt) => {
	const config = () => untracked(() => gantt.viewConfig());
	const canDrag = (segment) => {
		const interactions = gantt.getState().interactions;
		const event = segment.occurrence.event;

		return interactions.drag && !event.readOnly && event.draggable !== false;
	};
	const canResize = (segment) => {
		const interactions = gantt.getState().interactions;
		const event = segment.occurrence.event;

		return interactions.resize && !event.readOnly && event.resizable !== false &&
			segment.occurrence.end.getTime() > segment.occurrence.start.getTime();
	};

	return {
		canDrag,
		canResize,
		beginMove: (e, segment) => {
			if(e.button !== 0 || !untracked(() => canDrag(segment))) {
				return;
			}

			beginGesture({ gantt, kind: "move", origin: e.currentTarget, startEvent: e, segment, customMoveOverlay: Boolean(config().renderDragPreview), scheduleMode: config().scheduleMode });
		},
		beginResize: (e, segment, edge) => {
			if(e.button !== 0 || !untracked(() => canResize(segment))) {
				return;
			}

			e.stopPropagation();
			e.preventDefault();
			beginGesture({ gantt, kind: edge === "start" ? "resize-start" : "resize-end", origin: e.currentTarget, startEvent: e, segment, customResizeOverlay: Boolean(config().renderResizeIndicator), scheduleMode: config().scheduleMode });
		},
		beginCreate: (e) => {
			if(e.button !== 0 || !untracked(() => gantt.getState().interactions.selectSlot)) {
				return;
			}

			beginGesture({ gantt, kind: "create", origin: e.currentTarget, startEvent: e });
		}
	};
};
