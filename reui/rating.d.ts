/** Rating — read-only or clickable stars (ReUI, MIT, Keenthemes). */

import type { BaseProps, BindTuple, ClassValue, Controllable, MaybeThunk, QsComponent } from "../index.js";

export type RatingSize = "sm" | "default" | "lg";

export interface RatingProps extends BaseProps {
	/** Score; decimals draw partial stars. A plain value seeds it, a thunk drives it, `[state, key]` binds it. */
	value?: Controllable<number>;
	/** Two-way binding, as every value control takes (same as a `[state, "key"]` value). */
	bind?: BindTuple;
	/** Initial score when uncontrolled. Default 0. */
	defaultValue?: number;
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
	onValueChange?: (value: number) => void;
}

export const Rating: QsComponent<RatingProps>;
export function ratingVariants(props?: { size?: MaybeThunk<RatingSize>; class?: ClassValue }): string | (() => string);
export function ratingStarVariants(props?: { size?: MaybeThunk<RatingSize>; class?: ClassValue }): string | (() => string);
export function ratingValueVariants(props?: { size?: MaybeThunk<RatingSize>; class?: ClassValue }): string | (() => string);
