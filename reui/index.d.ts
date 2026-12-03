/**
 * @nemanjan00/qrp-shadcdn/reui — ReUI's own primitives (https://reui.io, MIT,
 * Copyright (c) 2025 Keenthemes Inc), ported to qrp.
 */

import type { BaseProps, ClassValue, Controllable, MaybeThunk, QsComponent } from "../index.js";

// --- rating ------------------------------------------------------------------

export type RatingSize = "sm" | "default" | "lg";

export interface RatingProps extends BaseProps {
	/** Score; decimals draw partial stars. A `[state, key]` tuple is written on click. */
	rating: Controllable<number>;
	/** Number of stars. Default 5. */
	maxRating?: number;
	size?: RatingSize;
	/** Show the score as a number after the stars. */
	showValue?: boolean;
	/** Classes for the value span (not the stars). */
	starClassName?: string;
	/** Stars take clicks and preview on hover. */
	editable?: boolean;
	/** Called with a whole number from 1 to `maxRating`. */
	onRatingChange?: (rating: number) => void;
}

export const Rating: QsComponent<RatingProps>;
export function ratingVariants(props?: { size?: MaybeThunk<RatingSize>; class?: ClassValue }): string | (() => string);
export function ratingStarVariants(props?: { size?: MaybeThunk<RatingSize>; class?: ClassValue }): string | (() => string);
export function ratingValueVariants(props?: { size?: MaybeThunk<RatingSize>; class?: ClassValue }): string | (() => string);
