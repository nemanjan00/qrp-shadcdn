/**
 * reui/timeline.js — Timeline: a vertical or horizontal run of steps, each
 * with a dot (TimelineIndicator), a connector (TimelineSeparator), a header,
 * a date, a title and content. Items whose `step` is at or before the active
 * step carry `data-completed`, which the parts style from.
 *
 *   Timeline({ defaultValue: 2 },
 *     TimelineItem({ step: 1 }, TimelineHeader(TimelineDate("Mar"), TimelineTitle("Init")),
 *       TimelineIndicator(), TimelineSeparator(), TimelineContent("…")))
 *
 * `value` (number, thunk, or `[state, "key"]`), `defaultValue` (default 1),
 * `onValueChange`, `orientation: "vertical" | "horizontal"`. Every part takes
 * `as` to swap its tag (ReUI's `render`).
 * Ported from ReUI (https://reui.io/docs/components/timeline, MIT, Keenthemes).
 */

import { el } from "@nemanjan00/qrp";
import { createContext } from "@nemanjan00/qrp/context";
import { parseArgs, pick, part, cn, controllable } from "../utils/index.js";

const TRANSLATE = /^(.*:)?-?translate-([xy])-.+$/;

/**
 * Last-wins for `translate-x-*` / `translate-y-*` under the same variants, as
 * tailwind-merge does: examples move the separator and indicator with their
 * own `group-data-[orientation=vertical]/timeline:translate-y-7`.
 * TODO(merge.js): utils/merge.js should group translate-x/y; then this goes away.
 *
 * @param {string|Function} classes class string or thunk
 * @returns {string|Function}
 */
const lastTranslateWins = (classes) => {
	if(typeof classes === "function") {
		return () => lastTranslateWins(classes());
	}

	const tokens = classes.split(" ");
	const keyOf = (token) => {
		const match = TRANSLATE.exec(token);

		return match ? `${match[1] || ""}${match[2]}` : null;
	};

	return tokens.filter((token, index) => {
		const key = keyOf(token);

		return key === null || !tokens.slice(index + 1).some((later) => keyOf(later) === key);
	}).join(" ");
};

/**
 * A positioned, aria-hidden part (indicator, separator) whose translate
 * utilities a caller's class may override.
 *
 * @param {string} slot
 * @param {string} base
 * @returns {Function}
 */
const markPart = (slot, base) => part("div", slot, (own) => lastTranslateWins(cn(base, own.class)), {
	attrs: { "aria-hidden": "true" }
});

/** The Timeline controller its items read: the active step and its setter. */
const TimelineContext = createContext(null);

/**
 * Timeline root.
 *
 * @param {object} [props]
 * @param {number|Function|Array} [props.value] active step (number, thunk, or [state, key])
 * @param {number} [props.defaultValue] initial step when uncontrolled (default 1)
 * @param {Function} [props.onValueChange] (step) => void
 * @param {("vertical"|"horizontal")} [props.orientation] default vertical
 * @param {string} [props.as] tag to render instead of <div>
 * @returns {HTMLElement}
 */
export const Timeline = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["as", "class", "value", "bind", "defaultValue", "onValueChange", "orientation"]);
	const orientation = own.orientation || "vertical";
	const value = controllable(own.bind || own.value, own.defaultValue === undefined ? 1 : own.defaultValue, own.onValueChange);
	const timeline = {
		orientation,
		activeStep: () => value.get(),
		setActiveStep: (step) => value.set(step)
	};

	const root = el(own.as || "div", Object.assign({ "data-orientation": orientation, "data-slot": "timeline" }, rest, {
		class: cn("group/timeline flex data-[orientation=horizontal]:w-full data-[orientation=horizontal]:flex-row data-[orientation=vertical]:flex-col", own.class)
	}), ...children);

	return TimelineContext.provide(root, timeline);
};

/**
 * One step. `step` is its 1-based position; it is completed while
 * `step <= activeStep`.
 *
 * @param {object} props
 * @param {number} props.step
 * @param {string} [props.as]
 * @returns {HTMLElement}
 */
export const TimelineItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["as", "class", "step"]);

	const node = el(own.as || "div", Object.assign({ "data-slot": "timeline-item" }, rest, {
		class: cn("group/timeline-item relative flex flex-1 flex-col gap-0.5 group-data-[orientation=vertical]/timeline:ms-8 group-data-[orientation=horizontal]/timeline:mt-8 group-data-[orientation=horizontal]/timeline:not-last:pe-8 group-data-[orientation=vertical]/timeline:not-last:pb-6 has-[+[data-completed]]:**:data-[slot=timeline-separator]:bg-primary", own.class)
	}), ...children);

	return TimelineContext.watch(node, (timeline, item) => {
		if(timeline && own.step <= timeline.activeStep()) {
			item.setAttribute("data-completed", "true");
		} else {
			item.removeAttribute("data-completed");
		}
	});
};

export const TimelineHeader = part("div", "timeline-header", "");

export const TimelineTitle = part("h3", "timeline-title", "font-medium text-sm");

export const TimelineDate = part("time", "timeline-date", "mb-1 block font-medium text-muted-foreground text-xs group-data-[orientation=vertical]/timeline:max-sm:h-4");

export const TimelineContent = part("div", "timeline-content", "text-muted-foreground text-sm");

export const TimelineIndicator = markPart("timeline-indicator", "group-data-[orientation=horizontal]/timeline:-top-6 group-data-[orientation=horizontal]/timeline:-translate-y-1/2 group-data-[orientation=vertical]/timeline:-left-6 group-data-[orientation=vertical]/timeline:-translate-x-1/2 absolute size-4 rounded-full border-2 border-primary/20 group-data-[orientation=vertical]/timeline:top-0 group-data-[orientation=horizontal]/timeline:left-0 group-data-completed/timeline-item:border-primary");

export const TimelineSeparator = markPart("timeline-separator", "group-data-[orientation=horizontal]/timeline:-top-6 group-data-[orientation=horizontal]/timeline:-translate-y-1/2 group-data-[orientation=vertical]/timeline:-left-6 group-data-[orientation=vertical]/timeline:-translate-x-1/2 absolute self-start bg-primary/10 group-last/timeline-item:hidden group-data-[orientation=horizontal]/timeline:h-0.5 group-data-[orientation=vertical]/timeline:h-[calc(100%-1rem-0.25rem)] group-data-[orientation=horizontal]/timeline:w-[calc(100%-1rem-0.25rem)] group-data-[orientation=vertical]/timeline:w-0.5 group-data-[orientation=horizontal]/timeline:translate-x-4.5 group-data-[orientation=vertical]/timeline:translate-y-4.5");
