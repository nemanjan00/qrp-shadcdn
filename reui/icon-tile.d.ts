/** IconTile — a tile framing one glyph (ReUI, MIT, Keenthemes). */

import type { ClassValue, MaybeThunk, QsComponent } from "../index.js";

export type IconTileVariant = "outline" | "elevated" | "soft" | "solid" | "frame";
export type IconTileSize = "xs" | "sm" | "default" | "lg" | "xl";
export type IconTileRadius = "default" | "full";

export interface IconTileProps {
	/** Default "outline"; also written as `data-variant`. */
	variant?: IconTileVariant;
	/** Default "default"; also written as `data-size`. */
	size?: IconTileSize;
	/** "full" makes the tile round. */
	radius?: IconTileRadius;
}

export const IconTile: QsComponent<IconTileProps>;
export function iconTileVariants(props?: {
	variant?: MaybeThunk<IconTileVariant>;
	size?: MaybeThunk<IconTileSize>;
	radius?: MaybeThunk<IconTileRadius>;
	class?: ClassValue;
}): string | (() => string);
