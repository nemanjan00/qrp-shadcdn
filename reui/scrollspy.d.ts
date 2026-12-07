/** Scrollspy — a nav that follows and drives a scroll container (ReUI, MIT, Keenthemes). */

import type { QsComponent } from "../index.js";

export type ScrollspyTarget = Element | Document | null | undefined;

export interface ScrollspyProps {
	/** The scroll container (or a thunk, for one built after the nav). A ScrollArea inside is followed through its viewport. */
	target?: ScrollspyTarget | (() => ScrollspyTarget);
	/** React-style ref, for code ported as-is. */
	targetRef?: { current: ScrollspyTarget };
	/** Called with the active section id on every sync. */
	onUpdate?: (id: string) => void;
	/** Pixels subtracted from each section's top. Per anchor: `data-<attr>-offset`. */
	offset?: number;
	/** Smooth scrolling on anchor click. Default true. */
	smooth?: boolean;
	/** Anchor attribute stem: anchors carry `data-<attr>-anchor="<id>"`. Default "scrollspy". */
	dataAttribute?: string;
	/** Mirror the active section in `location.hash`. Default true. */
	history?: boolean;
	/** Accepted for ReUI parity; unused. */
	throttleTime?: number;
}

export const Scrollspy: QsComponent<ScrollspyProps>;
