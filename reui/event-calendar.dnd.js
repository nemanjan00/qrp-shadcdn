/**
 * reui/event-calendar.dnd.js — EventCalendar's pointer gesture engine: move,
 * resize and drag-to-create over day cells (month, all-day row) and minute
 * columns (time grid, resources), with a cursor-carried clone, auto-scroll,
 * touch long-press, Escape/blur cancel and a validation hint. Vanilla DOM.
 * Ported from ReUI (https://reui.io/docs/components/event-calendar, MIT, Keenthemes).
 */

import { addDays, addMinutes, differenceInCalendarDays } from "date-fns";
import { snapMinutes, toZoned, zonedStartOfDay } from "./event-calendar.lib.js";

/** Activation policy: mouse 5px (create 4px), touch long-press 250ms / 5px. */
export const EVENT_CALENDAR_ACTIVATION = {
	moveDistancePx: 5,
	createDistancePx: 4,
	touchDelayMs: 250,
	touchTolerancePx: 5,
	autoScrollEdgePx: 48,
	autoScrollMaxStepPx: 15
};

const CARRY_BASE = "bg-background pointer-events-none fixed top-0 left-0 z-100 overflow-hidden rounded-sm opacity-90 shadow-md will-change-transform";
const HINT_BASE = "bg-background text-destructive border-destructive/40 pointer-events-none fixed top-0 left-0 z-100 rounded-md border px-2 py-0.5 text-xs font-medium shadow-sm";

const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

const marks = { gestureEndedAt: -Infinity, chipPressAt: -Infinity };

/** True right after a gesture ended, so its trailing click is ignored. */
export const wasRecentDrag = () => now() - marks.gestureEndedAt < 250;

/** Remember a press on an event chip (slot clicks ignore its trailing click). */
export const markChipPress = () => {
	marks.chipPressAt = now();
	window.addEventListener("pointerup", () => {
		marks.chipPressAt = now();
	}, { once: true, capture: true });
};

export const wasRecentChipPress = () => now() - marks.chipPressAt < 300;

const activeGestureCancels = new Set();

/** Cancel (and fully revert) every in-flight event calendar pointer gesture. */
export const cancelActiveEventCalendarGestures = () => {
	[...activeGestureCancels].forEach((cancel) => cancel());
};

const snapToPixel = (value) => {
	const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;

	return Math.round(value * dpr) / dpr;
};

const collectSurface = (origin, fallbackRoot) => {
	const root = origin.closest("[data-slot=event-calendar-time-grid]") ||
		origin.closest("[data-slot=event-calendar-resource-view]") ||
		origin.closest("[data-slot=event-calendar-month-view]") ||
		origin.closest("[data-slot=event-calendar]") ||
		fallbackRoot || null;
	const nodes = root ? Array.from(root.querySelectorAll("[data-ec-day]")) : [];
	const columns = nodes.filter((node) => node.dataset.ecBoundsStart !== undefined).map((node) => ({
		day: new Date(Number(node.dataset.ecDay)),
		rect: node.getBoundingClientRect(),
		boundsStartMin: Number(node.dataset.ecBoundsStart),
		boundsEndMin: Number(node.dataset.ecBoundsEnd),
		resourceId: node.dataset.ecResource
	}));
	const cells = nodes.filter((node) => node.dataset.ecBoundsStart === undefined).map((node) => ({
		day: new Date(Number(node.dataset.ecDay)),
		rect: node.getBoundingClientRect()
	}));
	const viewport = root ? root.querySelector("[data-slot=scroll-area-viewport]") : null;
	const startScroll = viewport ? viewport.scrollTop : 0;

	return {
		columns,
		cells,
		viewport,
		viewportRect: viewport ? viewport.getBoundingClientRect() : null,
		viewportStartScrollTop: startScroll,
		scrollTop: startScroll
	};
};

const findColumn = (surface, clientX) => {
	const inside = surface.columns.find((col) => clientX >= col.rect.left && clientX < col.rect.right);

	if(inside) {
		return inside;
	}

	const distance = (col) => Math.min(Math.abs(clientX - col.rect.left), Math.abs(clientX - col.rect.right));

	return surface.columns.reduce((best, col) => (!best || distance(col) < distance(best) ? col : best), undefined);
};

const findCell = (surface, x, y) => surface.cells.find((cell) => x >= cell.rect.left && x < cell.rect.right && y >= cell.rect.top && y < cell.rect.bottom);

const pointerMinutes = (surface, col, clientY) => {
	const scrollDelta = surface.scrollTop - surface.viewportStartScrollTop;
	const pxPerMinute = col.rect.height / Math.max(1, col.boundsEndMin - col.boundsStartMin);

	return col.boundsStartMin + (clientY - col.rect.top + scrollDelta) / pxPerMinute;
};

/**
 * A refused move/resize: once the pointer crosses the activation threshold,
 * show a not-allowed cursor and report it once via onDragBlocked.
 */
const beginBlockedGesture = (instance, startEvent, segment, gesture) => {
	const settings = instance.settings();
	const activation = Object.assign({}, EVENT_CALENDAR_ACTIVATION, settings.activation);
	const event = segment.occurrence.event;
	const disabled = (gesture === "move" ? event.draggable : event.resizable) === false;
	const reason = event.readOnly ? "readOnly" : (disabled ? "disabled" : "interactions-off");
	const pointerId = startEvent.pointerId;
	const flags = { activated: false, finished: false };

	const cleanup = () => {
		if(flags.finished) {
			return;
		}

		flags.finished = true;
		window.removeEventListener("pointermove", onMove);
		window.removeEventListener("pointerup", onRelease);
		window.removeEventListener("pointercancel", onRelease);
		window.removeEventListener("blur", cleanup);

		if(flags.activated) {
			document.body.style.cursor = "";
			document.body.classList.remove("ec-drag-blocked");
			marks.gestureEndedAt = now();
		}
	};

	const onMove = (e) => {
		if(e.pointerId !== pointerId || flags.activated ||
			Math.hypot(e.clientX - startEvent.clientX, e.clientY - startEvent.clientY) < activation.moveDistancePx) {
			return;
		}

		flags.activated = true;
		document.body.style.cursor = "not-allowed";
		document.body.classList.add("ec-drag-blocked");
		window.addEventListener("blur", cleanup);

		if(settings.onDragBlocked) {
			settings.onDragBlocked(segment.occurrence, { gesture, reason });
		}
	};

	const onRelease = (e) => {
		if(e.pointerId === pointerId) {
			cleanup();
		}
	};

	window.addEventListener("pointermove", onMove);
	window.addEventListener("pointerup", onRelease);
	window.addEventListener("pointercancel", onRelease);
};

/**
 * Start a pointer gesture.
 *
 * @param {object} config
 * @param {object} config.instance calendar instance
 * @param {("move"|"resize-start"|"resize-end"|"create")} config.kind
 * @param {HTMLElement} config.origin element the press started on
 * @param {PointerEvent} config.startEvent
 * @param {object} [config.segment] move/resize subject
 * @param {Date} [config.createDay] create anchor day
 * @param {boolean} [config.createAllDay]
 * @param {object} [config.ui] extra classes: dragCarry, dragCarryInvalid, dropHint
 */
const beginGesture = (config) => {
	const { instance, kind, origin, startEvent, segment } = config;
	const ui = config.ui || {};
	const { internals, api } = instance;
	const settings = instance.settings();
	const timeZone = settings.timeZone;
	const snap = settings.snapDuration;
	const activation = Object.assign({}, EVENT_CALENDAR_ACTIVATION, settings.activation);
	const startX = startEvent.clientX;
	const startY = startEvent.clientY;
	const pointerId = startEvent.pointerId;
	const rootEl = internals.getRootEl();
	const calendarRoot = origin.closest("[data-slot=event-calendar]") || rootEl;
	const announcer = calendarRoot ? calendarRoot.querySelector("[data-slot=event-calendar-announcer]") : null;
	const isTouch = startEvent.pointerType === "touch";
	const occurrence = segment ? segment.occurrence : null;
	const isBar = occurrence ? occurrence.allDay || occurrence.end.getTime() - occurrence.start.getTime() > 86400000 : false;
	const activationDistance = kind === "create" ? activation.createDistancePx : activation.moveDistancePx;
	const gestureCursor = kind.startsWith("resize") ? (isBar ? "ew-resize" : "ns-resize") : "grabbing";
	const carryClass = CARRY_BASE + (ui.dragCarry ? ` ${ui.dragCarry}` : "");
	const carryInvalidClass = `${carryClass} ring-destructive/60 ring-1` + (ui.dragCarryInvalid ? ` ${ui.dragCarryInvalid}` : "");

	// Mutable gesture state, in one place.
	const g = {
		active: kind.startsWith("resize") && !isTouch,
		surface: null,
		rafScroll: null,
		lastProposalKey: "",
		touchTimer: null,
		hintEl: null,
		lastValid: true,
		createAnchorMin: null,
		lastPointer: startEvent,
		grabOffsetMin: 0,
		grabLeadMs: 0,
		grabSegDurationMs: occurrence ? occurrence.end.getTime() - occurrence.start.getTime() : 0,
		grabDayOffset: 0,
		carryEl: null,
		carryDX: 0,
		carryDY: 0,
		finished: false
	};

	if(g.active) {
		g.surface = collectSurface(origin, rootEl);
	}

	const setBodyDragging = (on, invalid = false) => {
		document.body.classList.toggle("ec-dragging", on);
		document.body.style.cursor = on ? (invalid ? "not-allowed" : gestureCursor) : "";
		document.body.style.userSelect = on ? "none" : "";

		if(!on) {
			document.body.style.removeProperty("-webkit-user-select");
		}
	};

	const createCarry = () => {
		if(kind !== "move") {
			return;
		}

		const chip = origin.closest("[data-slot=event-calendar-event]") || origin;
		const rect = chip.getBoundingClientRect();
		const chipFont = getComputedStyle(chip);
		const carry = document.createElement("div");
		const clone = chip.cloneNode(true);

		g.carryDX = startX - rect.left;
		g.carryDY = startY - rect.top;
		carry.setAttribute("data-slot", "event-calendar-drag-carry");
		carry.setAttribute("aria-hidden", "true");
		carry.className = carryClass;
		carry.style.width = `${rect.width}px`;
		carry.style.height = `${rect.height}px`;
		carry.style.fontSize = chipFont.fontSize;
		carry.style.lineHeight = chipFont.lineHeight;
		carry.style.transform = `translate3d(${snapToPixel(rect.left)}px, ${snapToPixel(rect.top)}px, 0)`;
		clone.removeAttribute("data-dragging");
		clone.style.width = "100%";
		clone.style.height = "100%";
		carry.appendChild(clone);
		document.body.appendChild(carry);
		g.carryEl = carry;
	};

	const activate = () => {
		if(g.active) {
			return;
		}

		g.active = true;
		window.addEventListener("blur", onWindowBlur);
		g.surface = collectSurface(origin, rootEl);

		if(kind === "move" && occurrence) {
			const grabCell = findCell(g.surface, startX, startY);

			if(grabCell) {
				const originDay = zonedStartOfDay(occurrence.start, timeZone);
				const lastDay = zonedStartOfDay(new Date(Math.max(occurrence.end.getTime() - 1, occurrence.start.getTime())), timeZone);
				const offset = differenceInCalendarDays(zonedStartOfDay(grabCell.day, timeZone), originDay);

				if(offset >= 0 && offset <= differenceInCalendarDays(lastDay, originDay)) {
					g.grabDayOffset = offset;
				}
			}

			if(g.surface.columns.length > 0 && !isBar) {
				const col = findColumn(g.surface, startX);

				if(col) {
					const colDayStart = zonedStartOfDay(col.day, timeZone);
					const segStartMs = Math.max(occurrence.start.getTime(), colDayStart.getTime());

					g.grabLeadMs = segStartMs - occurrence.start.getTime();
					g.grabSegDurationMs = Math.min(occurrence.end.getTime(), addDays(colDayStart, 1).getTime()) - segStartMs;
					g.grabOffsetMin = pointerMinutes(g.surface, col, startY) - (segStartMs - colDayStart.getTime()) / 60000;
				}
			}
		}

		setBodyDragging(true);
		createCarry();
	};

	const proposeCreate = (e, surface) => {
		if(config.createAllDay || surface.columns.length === 0) {
			const anchor = zonedStartOfDay(config.createDay, timeZone);
			const cell = findCell(surface, e.clientX, e.clientY);
			const target = cell ? zonedStartOfDay(cell.day, timeZone) : anchor;

			return {
				start: anchor <= target ? anchor : target,
				end: addDays(anchor <= target ? target : anchor, 1),
				allDay: true,
				dayGranular: true
			};
		}

		const col = findColumn(surface, startX);

		if(!col) {
			return null;
		}

		if(g.createAnchorMin === null) {
			g.createAnchorMin = snapMinutes(pointerMinutes(surface, col, startY), snap);
		}

		const anchorMin = g.createAnchorMin;
		const curMin = snapMinutes(pointerMinutes(surface, col, e.clientY), snap);
		const lo = Math.max(col.boundsStartMin, Math.min(anchorMin, curMin));
		const hi = Math.min(col.boundsEndMin, Math.max(anchorMin, curMin, lo + snap));
		const dayStart = zonedStartOfDay(col.day, timeZone);

		return { start: addMinutes(dayStart, lo), end: addMinutes(dayStart, hi), allDay: false, resourceId: col.resourceId };
	};

	const proposeDays = (e, surface, overCell) => {
		const durationMs = occurrence.end.getTime() - occurrence.start.getTime();
		const cell = overCell || findCell(surface, startX, startY);

		if(!cell) {
			return null;
		}

		const targetDay = zonedStartOfDay(cell.day, timeZone);

		if(kind === "move") {
			const originDay = zonedStartOfDay(occurrence.start, timeZone);
			const delta = differenceInCalendarDays(targetDay, originDay) - g.grabDayOffset;
			const start = addDays(toZoned(occurrence.start, timeZone), delta);

			return { start, end: new Date(start.getTime() + durationMs), allDay: occurrence.allDay, dayGranular: true };
		}

		if(kind === "resize-start") {
			const time = occurrence.start.getTime() - zonedStartOfDay(occurrence.start, timeZone).getTime();
			const start = new Date(targetDay.getTime() + time);

			return start >= occurrence.end ? null : { start, end: occurrence.end, allDay: occurrence.allDay, dayGranular: true };
		}

		const time = occurrence.allDay ? 0 : occurrence.end.getTime() - zonedStartOfDay(occurrence.end, timeZone).getTime();
		const end = occurrence.allDay ? addDays(targetDay, 1) : new Date(addDays(targetDay, time > 0 ? 0 : 1).getTime() + time);

		return end <= occurrence.start ? null : { start: occurrence.start, end, allDay: occurrence.allDay, dayGranular: true };
	};

	const proposeMinutes = (e, surface) => {
		const durationMs = occurrence.end.getTime() - occurrence.start.getTime();
		const col = findColumn(surface, e.clientX);

		if(!col) {
			return null;
		}

		const dayStart = zonedStartOfDay(col.day, timeZone);
		const rawMin = pointerMinutes(surface, col, e.clientY);

		if(kind === "move") {
			const newStartMin = snapMinutes(rawMin - g.grabOffsetMin, snap);
			const chipDurationMin = Math.round(g.grabSegDurationMs / 60000);
			const clamped = Math.min(Math.max(newStartMin, col.boundsStartMin), col.boundsEndMin - chipDurationMin);
			const start = new Date(addMinutes(dayStart, clamped).getTime() - g.grabLeadMs);

			return { start, end: new Date(start.getTime() + durationMs), allDay: false, resourceId: col.resourceId };
		}

		const min = snapMinutes(rawMin, snap);
		const occStartMinInCol = Math.round((occurrence.start.getTime() - dayStart.getTime()) / 60000);
		const occEndMinInCol = Math.round((occurrence.end.getTime() - dayStart.getTime()) / 60000);

		if(kind === "resize-start") {
			const clamped = Math.min(Math.max(min, col.boundsStartMin), Math.min(occEndMinInCol - snap, col.boundsEndMin));
			const start = addMinutes(dayStart, clamped);

			return start >= occurrence.end ? null : { start, end: occurrence.end, allDay: false };
		}

		const clamped = Math.max(Math.min(min, col.boundsEndMin), Math.max(occStartMinInCol + snap, col.boundsStartMin));
		const end = addMinutes(dayStart, clamped);

		return end <= occurrence.start ? null : { start: occurrence.start, end, allDay: false };
	};

	const computeProposal = (e) => {
		const surface = g.surface;

		if(!surface) {
			return null;
		}

		if(kind === "create") {
			return proposeCreate(e, surface);
		}

		if(!occurrence) {
			return null;
		}

		const overCell = findCell(surface, e.clientX, e.clientY);

		// A timed event dropped on the all-day lane converts to a full day.
		if(kind === "move" && !isBar && surface.columns.length > 0 && overCell !== undefined) {
			const targetDay = zonedStartOfDay(overCell.day, timeZone);

			return { start: targetDay, end: addDays(targetDay, 1), allDay: true, dayGranular: true };
		}

		if(surface.columns.length === 0 || (isBar && overCell !== undefined)) {
			return proposeDays(e, surface, overCell);
		}

		return proposeMinutes(e, surface);
	};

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
			const draft = Object.assign({}, proposal, { view: instance.sel.view() });

			delete draft.dayGranular;

			if(settings.canSelectSlot && !settings.canSelectSlot(draft)) {
				return;
			}

			internals.setSlotDraft(draft);
			return;
		}

		const update = Object.assign({ event: occurrence.event, occurrence }, proposal, { source: kind === "move" ? "drag" : kind });

		delete update.dayGranular;

		const valid = settings.canDropEvent ? settings.canDropEvent(update) : true;

		g.lastValid = valid;
		setBodyDragging(true, !valid);
		internals.setDrag({
			kind,
			occurrence,
			proposedStart: proposal.start,
			proposedEnd: proposal.end,
			proposedAllDay: proposal.allDay,
			proposedDayGranular: proposal.dayGranular || false,
			proposedResourceId: proposal.resourceId,
			valid
		});
	};

	const positionCarry = (e) => {
		if(!g.carryEl) {
			return;
		}

		const cls = g.lastValid ? carryClass : carryInvalidClass;

		g.carryEl.style.transform = `translate3d(${snapToPixel(e.clientX - g.carryDX)}px, ${snapToPixel(e.clientY - g.carryDY)}px, 0)`;

		if(g.carryEl.className !== cls) {
			g.carryEl.className = cls;
		}
	};

	const updateHint = (e) => {
		if(g.lastValid || !g.active) {
			if(g.hintEl) {
				g.hintEl.remove();
			}

			g.hintEl = null;
			return;
		}

		if(!g.hintEl) {
			g.hintEl = document.createElement("div");
			g.hintEl.setAttribute("data-slot", "event-calendar-drop-hint");
			g.hintEl.className = HINT_BASE + (ui.dropHint ? ` ${ui.dropHint}` : "");
			g.hintEl.textContent = settings.i18n.labels.dropNotAllowed;
			document.body.appendChild(g.hintEl);
		}

		g.hintEl.style.transform = `translate3d(${snapToPixel(e.clientX + 12)}px, ${snapToPixel(e.clientY + 16)}px, 0)`;
	};

	const autoScroll = (e) => {
		const surface = g.surface;
		const rect = surface ? surface.viewportRect : null;

		if(!surface || !surface.viewport || !rect) {
			return;
		}

		const edge = activation.autoScrollEdgePx;
		const step = activation.autoScrollMaxStepPx;
		const delta = (() => {
			if(e.clientY < rect.top) {
				return 0;
			}

			if(e.clientY < rect.top + edge) {
				return -step * ((rect.top + edge - e.clientY) / edge);
			}

			if(e.clientY > rect.bottom - edge) {
				return step * Math.min(1, (e.clientY - (rect.bottom - edge)) / edge);
			}

			return 0;
		})();

		if(g.rafScroll) {
			cancelAnimationFrame(g.rafScroll);
		}

		if(delta === 0) {
			return;
		}

		const tick = () => {
			const before = surface.viewport.scrollTop;

			surface.viewport.scrollTop = before + delta;

			const applied = surface.viewport.scrollTop - before;

			if(applied === 0) {
				return;
			}

			surface.scrollTop += applied;
			applyProposal(e);
			g.rafScroll = requestAnimationFrame(tick);
		};

		g.rafScroll = requestAnimationFrame(tick);
	};

	const cleanup = () => {
		if(g.finished) {
			return;
		}

		g.finished = true;
		activeGestureCancels.delete(cancel);
		window.removeEventListener("pointermove", onPointerMove);
		window.removeEventListener("pointerup", onPointerUp);
		window.removeEventListener("pointercancel", onCancel);
		window.removeEventListener("blur", onWindowBlur);
		window.removeEventListener("keydown", onKeyDown, true);

		if(g.rafScroll) {
			cancelAnimationFrame(g.rafScroll);
		}

		clearTimeout(g.touchTimer);

		if(g.hintEl) {
			g.hintEl.remove();
		}

		if(g.carryEl) {
			g.carryEl.remove();
		}

		g.hintEl = null;
		g.carryEl = null;
		setBodyDragging(false);
	};

	const cancel = () => {
		cleanup();

		if(g.active) {
			marks.gestureEndedAt = now();
			internals.setDrag(null);
			internals.setSlotDraft(null);
		}
	};

	const onKeyDown = (e) => {
		if(e.key === "Escape") {
			e.stopPropagation();
			cancel();
		}
	};

	const onWindowBlur = () => cancel();

	const onPointerMove = (e) => {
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
		autoScroll(e);
		updateHint(e);
		positionCarry(e);
	};

	const commitCreate = () => {
		const draft = instance.sel.slotDraft();

		internals.setSlotDraft(null);

		if(draft) {
			api.select({ slot: { start: draft.start, end: draft.end, allDay: draft.allDay } });

			if(settings.onSelectSlot) {
				settings.onSelectSlot(draft);
			}
		}
	};

	const commitDrag = () => {
		const drag = instance.sel.drag();

		internals.setDrag(null);

		if(!drag || !occurrence) {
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
			source: kind === "move" ? "drag" : kind
		});

		if(committed && announcer) {
			announcer.textContent = `${occurrence.event.title}, ${settings.i18n.functions.formatEventTime(
				toZoned(committed.start, timeZone),
				toZoned(committed.end, timeZone),
				committed.allDay,
				{ locale: settings.locale }
			)}`;
		}
	};

	const onPointerUp = (e) => {
		if(e.pointerId !== pointerId) {
			return;
		}

		cleanup();

		if(!g.active) {
			return;
		}

		marks.gestureEndedAt = now();

		if(kind === "create") {
			commitCreate();
		} else {
			commitDrag();
		}
	};

	const onCancel = (e) => {
		if(e.pointerId === pointerId) {
			cancel();
		}
	};

	window.addEventListener("pointermove", onPointerMove);
	window.addEventListener("pointerup", onPointerUp);
	window.addEventListener("pointercancel", onCancel);

	if(g.active) {
		window.addEventListener("blur", onWindowBlur);
	}

	window.addEventListener("keydown", onKeyDown, true);
	activeGestureCancels.add(cancel);

	if(isTouch && !g.active) {
		g.touchTimer = setTimeout(() => {
			activate();
			applyProposal(g.lastPointer);
		}, activation.touchDelayMs);
	}
};

/**
 * Gesture starters bound to one calendar instance.
 *
 * @param {object} instance calendar instance
 * @param {Function} [ui] () => { dragCarry, dragCarryInvalid, dropHint } classes
 */
export const calendarGestures = (instance, ui) => {
	const uiClasses = () => (ui ? ui() : {});
	const canDrag = (segment) => {
		const event = segment.occurrence.event;

		return instance.sel.interactions().drag && !event.readOnly && event.draggable !== false;
	};
	const canResize = (segment) => {
		const event = segment.occurrence.event;

		return instance.sel.interactions().resize && !event.readOnly && event.resizable !== false;
	};

	return {
		canDrag,
		canResize,
		beginMove: (e, segment) => {
			if(e.button !== 0) {
				return;
			}

			if(!canDrag(segment)) {
				beginBlockedGesture(instance, e, segment, "move");
				return;
			}

			beginGesture({ instance, kind: "move", origin: e.currentTarget, startEvent: e, segment, ui: uiClasses() });
		},
		beginResize: (e, segment, edge) => {
			if(e.button !== 0) {
				return;
			}

			e.stopPropagation();

			if(!canResize(segment)) {
				beginBlockedGesture(instance, e, segment, "resize");
				return;
			}

			e.preventDefault();
			beginGesture({ instance, kind: edge === "start" ? "resize-start" : "resize-end", origin: e.currentTarget, startEvent: e, segment, ui: uiClasses() });
		},
		beginCreate: (e, day, allDay) => {
			if(e.button !== 0 || !instance.sel.interactions().selectSlot) {
				return;
			}

			beginGesture({ instance, kind: "create", origin: e.currentTarget, startEvent: e, createDay: day, createAllDay: allDay, ui: uiClasses() });
		}
	};
};
