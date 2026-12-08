// Type usage suite for @nemanjan00/qrp-shadcdn/styles: `npm run typecheck`
// compiles it in strict mode. Nothing here runs.

import { setStyle, getStyle, applyStyle, lookClasses, LOOKS } from "../styles/index.js";
import type { LookData, LookName } from "../styles/index.js";

declare const nova: LookData;
declare const base: LookData;

setStyle(nova, base);
setStyle(null);
applyStyle(document.body);

const active: LookName | null = getStyle();
const classes: string | null = lookClasses(nova, base, "button", { variant: "outline", size: "sm" });
const reuiBadge: string | null = lookClasses(nova, base, "reui:badge");
const looks: LookName[] = LOOKS;
const buttonCva = nova.ui.cva.buttonVariants;
const sizes: Record<string, string> | undefined = buttonCva && buttonCva.variants ? buttonCva.variants.size : undefined;

// @ts-expect-error a look is its data, not its name
setStyle("nova");

// @ts-expect-error variant values are strings
lookClasses(nova, base, "button", { size: 2 });

export { active, classes, reuiBadge, looks, sizes };
