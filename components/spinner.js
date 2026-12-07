/**
 * components/spinner.js — Spinner.
 * https://ui.shadcn.com/docs/components/spinner
 */

import { parseArgs, cn } from "../utils/index.js";
import { Loader2Icon } from "../icons/index.js";

export const Spinner = (...args) => {
	const { props } = parseArgs(args);

	// A labelled status must not be aria-hidden (icons default to it; lucide-react
	// drops it once the icon has an aria-label, as shadcn's Spinner does).
	return Loader2Icon(Object.assign({ role: "status", "aria-label": "Loading", "aria-hidden": undefined, "data-slot": "spinner" }, props, {
		class: cn("size-4 animate-spin", props.class)
	}));
};
