/** Alert — ReUI's status callout with an action slot (ReUI, MIT, Keenthemes). */

import type { ClassValue, MaybeThunk, QsComponent } from "../index.js";

export type ReuiAlertVariant = "default" | "destructive" | "info" | "success" | "warning" | "invert";

export const Alert: QsComponent<{ variant?: MaybeThunk<ReuiAlertVariant> }>;
export const AlertTitle: QsComponent;
export const AlertDescription: QsComponent;
/** Buttons beside the text on sm+ (third column), under it below sm. */
export const AlertAction: QsComponent;
export function alertVariants(props?: { variant?: MaybeThunk<ReuiAlertVariant>; class?: ClassValue }): string | (() => string);
