/** Frame — a muted shell around one or more panels (ReUI, MIT, Keenthemes). */

import type { ClassValue, MaybeThunk, QsComponent } from "../index.js";

export type FrameVariant = "default" | "inverse" | "ghost";
export type FrameSpacing = "xs" | "sm" | "default" | "lg";

export interface FrameProps {
	variant?: MaybeThunk<FrameVariant>;
	/** Panel padding scale; also written as `data-spacing`. */
	spacing?: MaybeThunk<FrameSpacing>;
	/** Join the panels into one column. */
	stacked?: MaybeThunk<boolean>;
	/** Drop the frame's padding so panels sit flush. */
	dense?: MaybeThunk<boolean>;
}

export const Frame: QsComponent<FrameProps>;
/** `fit` sizes the panel to its content instead of growing to fill the frame. */
export const FramePanel: QsComponent<{ fit?: MaybeThunk<boolean> }>;
export const FrameHeader: QsComponent;
export const FrameTitle: QsComponent;
export const FrameDescription: QsComponent;
export const FrameFooter: QsComponent;
export function frameVariants(props?: FrameProps & { class?: ClassValue }): string | (() => string);
