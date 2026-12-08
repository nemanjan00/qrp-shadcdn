/**
 * reui/gantt.bar.js — GanttBar, the one interactive bar: a button carrying
 * the bar's a11y label, selection, progress fill, done mark, milestone
 * diamond, resize handles, hover tooltip and (with `renderEventMenu`) a
 * context menu. `GANTT_COLORS` lists the palette presets.
 * Ported from ReUI (https://reui.io/docs/components/gantt, MIT, Keenthemes).
 */

import { el, state, untracked, onDispose } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, uid, read } from "../utils/index.js";
import { Tooltip, TooltipTrigger, TooltipContent } from "../components/tooltip.js";
import { ContextMenu, ContextMenuTrigger, ContextMenuContent } from "../components/context-menu.js";
import { CheckIcon, RepeatIcon } from "../icons/index.js";
import { ganttLazy } from "./gantt.core.js";
import { ganttGestures, wasRecentDrag } from "./gantt.dnd.js";
import { flattenResources, getBaselineVariance, resolveEventBaseline, toZoned } from "./gantt.lib.js";

/** Tailwind palette presets for bar colors. */
export const GANTT_COLORS = Object.freeze([
	{ name: "Blue", value: "var(--color-blue-500)" },
	{ name: "Emerald", value: "var(--color-emerald-500)" },
	{ name: "Violet", value: "var(--color-violet-500)" },
	{ name: "Rose", value: "var(--color-rose-500)" },
	{ name: "Amber", value: "var(--color-amber-500)" },
	{ name: "Cyan", value: "var(--color-cyan-500)" },
	{ name: "Orange", value: "var(--color-orange-500)" },
	{ name: "Pink", value: "var(--color-pink-500)" },
	{ name: "Teal", value: "var(--color-teal-500)" },
	{ name: "Indigo", value: "var(--color-indigo-500)" }
]);

/** Tooltip delay of a bar (ReUI's per-bar TooltipProvider). */
const BAR_TOOLTIP_DELAY = 500;

const BAR_CLASS = [
	"group/gantt-bar-group text-foreground @container relative flex w-full min-w-0 cursor-pointer touch-none items-center gap-1.5 overflow-hidden rounded-sm px-1.5 py-0.5 text-start leading-normal select-none",
	"focus-visible:ring-ring/50 outline-none focus-visible:ring-2",
	"bg-(--gantt-event-color)/20 hover:bg-(--gantt-event-color)/30",
	"data-[drag-kind=move]:opacity-0",
	"data-[drag-kind=resize-start]:opacity-40 data-[drag-kind=resize-end]:opacity-40",
	"data-selected:bg-(--gantt-event-color)/30"
];

const HANDLE_CLASS = {
	start: "absolute inset-y-0 start-0.5 flex w-2 cursor-ew-resize items-center justify-start opacity-0 group-hover/gantt-bar-group:opacity-100 pointer-coarse:opacity-100",
	end: "absolute inset-y-0 end-0.5 flex w-2 cursor-ew-resize items-center justify-end opacity-0 group-hover/gantt-bar-group:opacity-100 pointer-coarse:opacity-100"
};

const flag = (value) => (value ? "true" : null);

/**
 * Build a bar for a known gantt instance.
 *
 * @param {object} gantt
 * @param {object} props
 * @param {Function} props.segment () => GanttSegment
 * @param {Function} [props.labelOutside] () => boolean
 * @param {Function} [props.rowTitle] () => string
 * @param {*} [props.class]
 * @param {Array} [children] replaces the default content
 * @returns {Renderable}
 */
export const ganttBar = (gantt, props, children = []) => {
	const [own, rest] = pick(props, ["segment", "labelOutside", "rowTitle", "class"]);
	const gestures = ganttGestures(gantt);
	const config = () => gantt.viewConfig();
	const settings = () => gantt.settings();
	const segment = () => read(own.segment);
	const occurrence = () => segment().occurrence;
	const event = () => occurrence().event;
	const ui = state({ tip: false, hovering: false, pressed: false });
	const hoverTimer = { id: 0 };
	const isSelected = () => gantt.getState().selection.eventKeys.includes(occurrence().key);
	const drag = () => gantt.getState().drag;
	const isDragging = () => Boolean(drag() && drag().occurrence.key === occurrence().key);
	const dragKind = () => (isDragging() ? drag().kind : null);
	const anyInteracting = () => ui.tip && (drag() !== null || gantt.getState().slotDraft !== null);
	const progress = () => (typeof event().progress === "number" ? Math.min(Math.max(Math.round(event().progress), 0), 100) : null);
	const milestone = () => occurrence().end.getTime() === occurrence().start.getTime();
	const baseline = () => (config().baselineBars ? resolveEventBaseline(event()) : null);
	const timeLabel = () => settings().i18n.functions.formatEventTime(
		toZoned(occurrence().start, settings().timeZone),
		toZoned(occurrence().end, settings().timeZone),
		occurrence().allDay,
		settings().locale
	);
	const plannedLabel = () => {
		const plan = baseline();

		if(!plan) {
			return undefined;
		}

		return settings().i18n.labels.planned(settings().i18n.functions.formatEventTime(
			toZoned(plan.start, settings().timeZone),
			toZoned(plan.end, settings().timeZone),
			occurrence().allDay,
			settings().locale
		));
	};
	const rowTitle = () => {
		const given = read(own.rowTitle);

		if(given !== undefined || !event().resourceId) {
			return given;
		}

		const found = flattenResources(settings().resources).find((entry) => entry.resource.id === event().resourceId);

		return found ? found.resource.title : undefined;
	};
	const renderProps = () => ({ occurrence: occurrence(), segment: segment(), isDragging: isDragging(), isSelected: isSelected() });
	const consumerOwnsContent = () => children.length > 0 || Boolean(config().renderEvent);

	const defaultContent = () => [
		occurrence().isRecurring ? RepeatIcon({ class: "size-2.5 shrink-0 opacity-70", "aria-hidden": "true" }) : null,
		el("span", { class: "truncate font-medium" }, event().title),
		!occurrence().allDay && segment().isStart
			? el("span", { class: "text-muted-foreground hidden truncate @[8rem]:inline" }, timeLabel())
			: null
	];

	const content = () => {
		if(children.length) {
			return children;
		}

		if(config().renderEvent) {
			return config().renderEvent(renderProps());
		}

		return read(own.labelOutside) || milestone() ? null : defaultContent();
	};

	const resizeHandle = (edge) => el("span", {
		"data-slot": "gantt-resize-handle",
		"data-edge": edge,
		class: HANDLE_CLASS[edge],
		onpointerdown: (e) => gestures.beginResize(e, untracked(segment), edge)
	}, el("span", { "aria-hidden": "true", class: "bg-foreground/40 h-2.5 w-0.5 rounded-full" }));

	const body = () => {
		const done = progress() === 100;
		const showResize = gestures.canResize(segment());

		return [
			milestone() && !consumerOwnsContent()
				? el("span", {
					"aria-hidden": "true",
					"data-slot": "gantt-bar-milestone",
					class: cn("size-2.5 shrink-0 rotate-45 rounded-[2px] border border-(--gantt-event-color) bg-(--gantt-event-color)/80", isSelected() && "ring-ring/50 ring-2")
				})
				: null,
			progress() !== null && !milestone()
				? el("span", {
					"aria-hidden": "true",
					"data-slot": "gantt-bar-progress",
					class: "pointer-events-none absolute inset-y-0 start-0 border-e border-(--gantt-event-color)/65 bg-(--gantt-event-color)/40 data-full:border-e-0",
					"data-full": flag(done),
					style: { width: `${progress()}%` }
				})
				: null,
			done && !consumerOwnsContent() && !milestone() ? CheckIcon({ class: "relative size-2.5 shrink-0 opacity-80", "aria-hidden": "true" }) : null,
			content(),
			showResize && segment().isStart ? resizeHandle("start") : null,
			showResize && segment().isEnd ? resizeHandle("end") : null
		];
	};

	const button = el("button", Object.assign({
		type: "button",
		id: uid("gantt-bar"),
		"data-slot": "gantt-bar",
		"data-milestone": () => flag(milestone()),
		"data-all-day": () => flag(occurrence().allDay),
		"data-recurring": () => flag(occurrence().isRecurring),
		"data-selected": () => flag(isSelected()),
		"data-dragging": () => flag(isDragging()),
		"data-drag-kind": dragKind,
		"data-past": () => flag(occurrence().end.getTime() < Date.now()),
		"data-label-outside": () => flag(read(own.labelOutside)),
		"data-progress": () => (progress() === null ? null : String(progress())),
		"data-completed": () => flag(progress() === 100),
		"data-baseline": () => flag(Boolean(baseline())),
		"data-baseline-variance": () => (baseline() ? getBaselineVariance(event()) : null),
		"aria-label": () => settings().i18n.functions.formatEventAriaLabel({
			title: event().title,
			timeLabel: timeLabel(),
			milestoneLabel: milestone() ? settings().i18n.labels.milestone : undefined,
			rowTitle: rowTitle(),
			progressLabel: progress() !== null ? settings().i18n.labels.progress(progress()) : undefined,
			plannedLabel: plannedLabel(),
			continues: segment().continuesBefore || segment().continuesAfter
		}),
		style: () => ({ "--gantt-event-color": event().color || "var(--color-primary)" }),
		onpointerdown: (e) => {
			e.stopPropagation();
			gestures.beginMove(e, untracked(segment));
		},
		// A hover is pointer MOVEMENT over the bar (Radix's tooltip opens on
		// pointermove): an enter alone (a capture release after a drag, a bar
		// re-rendered under a resting cursor) opens nothing. A movement that
		// comes after the stock Tooltip's dropped open schedules it here.
		onpointermove: (e) => {
			if(ui.hovering || e.pointerType === "touch" || e.buttons !== 0 || wasRecentDrag()) {
				return;
			}

			ui.hovering = true;
			clearTimeout(hoverTimer.id);
			hoverTimer.id = setTimeout(() => {
				if(ui.hovering && !ui.pressed) {
					ui.tip = true;
				}
			}, BAR_TOOLTIP_DELAY);
		},
		onpointerleave: () => {
			clearTimeout(hoverTimer.id);
			ui.hovering = false;
			ui.pressed = false;
		},
		onclick: (e) => {
			e.stopPropagation();

			if(wasRecentDrag()) {
				return;
			}

			const current = untracked(occurrence);

			gantt.api.selectEvent(current.key);

			if(untracked(settings).onEventClick) {
				untracked(settings).onEventClick(current, e);
			}
		},
		ondblclick: (e) => {
			e.stopPropagation();

			if(untracked(settings).onEventDoubleClick) {
				untracked(settings).onEventDoubleClick(untracked(occurrence), e);
			}
		}
	}, rest, {
		class: () => cn(
			BAR_CLASS,
			milestone() && "justify-center bg-transparent px-0 hover:bg-transparent data-selected:bg-transparent",
			segment().continuesBefore && "rounded-s-none",
			segment().continuesAfter && "rounded-e-none",
			config().classNames && config().classNames.event,
			read(own.class)
		)
	}), body);

	// Base UI closes a tooltip on any press inside its trigger (a resize
	// handle included, which stops propagation), so the hint stays shut
	// after a drag or resize ends under the pointer; a pending hover open is
	// dropped until the pointer leaves and comes back.
	button.addEventListener("pointerdown", () => {
		clearTimeout(hoverTimer.id);
		ui.tip = false;
		ui.pressed = true;
	}, true);
	onDispose(() => clearTimeout(hoverTimer.id));

	Tooltip({
		delayDuration: BAR_TOOLTIP_DELAY,
		open: () => ui.tip && !anyInteracting(),
		onOpenChange: (next) => {
			// opens only on hover; focus opens are dropped
			if(next && (!ui.hovering || ui.pressed)) {
				return;
			}

			ui.tip = next;
		}
	}, TooltipTrigger(button), TooltipContent({ side: "top", class: "pointer-events-none" },
		el("div", { class: "font-medium" }, () => event().title),
		el("div", { class: "opacity-80" }, timeLabel),
		() => (plannedLabel() ? el("div", { class: "opacity-80" }, plannedLabel()) : null)));

	const menu = untracked(() => (config().renderEventMenu ? config().renderEventMenu(renderProps()) : null));

	if(!menu) {
		return button;
	}

	return ContextMenu(ContextMenuTrigger(button), ContextMenuContent({ "data-slot": "gantt-bar-menu", class: "min-w-44" }, menu));
};

/**
 * `GanttBar({ segment, labelOutside, rowTitle, class }, ...children)` — a bar
 * for use inside a Gantt (renderEvent content, custom rows). `segment` is the
 * GanttSegment (value or thunk); children replace the default content.
 */
export const GanttBar = (...args) => {
	const { props, children } = parseArgs(args);

	return ganttLazy((gantt) => ganttBar(gantt, Object.assign({}, props, { segment: props.segment }), children));
};
