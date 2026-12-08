/** Timeline — a run of steps with dots and connectors (ReUI, MIT, Keenthemes). */

import type { BindTuple, Controllable, QsComponent } from "../index.js";

export type TimelineOrientation = "vertical" | "horizontal";

export interface TimelineProps {
	/** Active step; items with `step <= value` are completed. */
	value?: Controllable<number>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	/** Initial step when uncontrolled. Default 1. */
	defaultValue?: number;
	onValueChange?: (step: number) => void;
	/** Default "vertical". */
	orientation?: TimelineOrientation;
}

export interface TimelineItemProps {
	/** 1-based position, compared with the active step. */
	step: number;
}

export const Timeline: QsComponent<TimelineProps>;
export const TimelineItem: QsComponent<TimelineItemProps>;
export const TimelineHeader: QsComponent;
export const TimelineTitle: QsComponent;
export const TimelineDate: QsComponent;
export const TimelineContent: QsComponent;
export const TimelineIndicator: QsComponent;
export const TimelineSeparator: QsComponent;
