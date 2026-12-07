/** Badge — ReUI's badge with status, light and outline variants (ReUI, MIT, Keenthemes). */

import type { ClassValue, MaybeThunk, QsComponent } from "../index.js";

type Tone = "primary" | "warning" | "success" | "info" | "destructive" | "invert" | "focus";

export type ReuiBadgeVariant = "default" | "outline" | "secondary" | "info" | "success" | "warning" |
	"destructive" | "focus" | "invert" | `${Tone}-light` | `${Tone}-outline`;
export type ReuiBadgeSize = "xs" | "sm" | "default" | "lg" | "xl";
export type ReuiBadgeRadius = "default" | "full";

export interface ReuiBadgeProps {
	variant?: MaybeThunk<ReuiBadgeVariant>;
	size?: MaybeThunk<ReuiBadgeSize>;
	radius?: MaybeThunk<ReuiBadgeRadius>;
	/** Swaps the tag (ReUI's `render`), e.g. `as: "a", href: "#"`. */
	as?: string;
}

export const Badge: QsComponent<ReuiBadgeProps>;
export function badgeVariants(props?: Omit<ReuiBadgeProps, "as"> & { class?: ClassValue }): string | (() => string);
