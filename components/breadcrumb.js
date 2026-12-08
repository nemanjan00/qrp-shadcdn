/**
 * components/breadcrumb.js — Breadcrumb and its parts.
 * https://ui.shadcn.com/docs/components/breadcrumb
 */

import { el } from "@nemanjan00/qrp";
import { part, parseArgs, pick, cn, applyProps } from "../utils/index.js";
import { ChevronRightIcon, MoreHorizontalIcon } from "../icons/index.js";

export const Breadcrumb = part("nav", "breadcrumb", "", { attrs: { "aria-label": "breadcrumb" } });
export const BreadcrumbList = part("ol", "breadcrumb-list", "flex flex-wrap items-center gap-1.5 text-sm break-words text-muted-foreground sm:gap-2.5");
export const BreadcrumbItem = part("li", "breadcrumb-item", "inline-flex items-center gap-1.5");

const linkClasses = "transition-colors hover:text-foreground";
const linkPart = part("a", "breadcrumb-link", linkClasses);

/**
 * `BreadcrumbLink({ href }, "Home")`; `as` swaps the tag. `asChild` makes a
 * single element child the link (shadcn's asChild): it takes the link's slot,
 * classes and props, e.g. `BreadcrumbLink({ asChild: true }, Button(…))`.
 */
export const BreadcrumbLink = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["asChild", "class"]);
	const only = own.asChild && children.length === 1 && children[0] instanceof Element ? children[0] : null;

	if(!only) {
		return linkPart(Object.assign({}, rest, { class: own.class }), ...children);
	}

	return applyProps(only, Object.assign({}, rest, {
		"data-slot": "breadcrumb-link",
		class: cn(linkClasses, own.class)
	}));
};

export const BreadcrumbPage = part("span", "breadcrumb-page", "font-normal text-foreground", {
	attrs: { role: "link", "aria-disabled": "true", "aria-current": "page" }
});

/** Renders a chevron unless given children (e.g. a slash icon). */
export const BreadcrumbSeparator = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("li", Object.assign({ "data-slot": "breadcrumb-separator", role: "presentation", "aria-hidden": "true" }, rest, {
		class: cn("[&>svg]:size-3.5", own.class)
	}), ...(children.length > 0 ? children : [ChevronRightIcon()]));
};

export const BreadcrumbEllipsis = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return el("span", Object.assign({ "data-slot": "breadcrumb-ellipsis", role: "presentation", "aria-hidden": "true" }, rest, {
		class: cn("flex size-9 items-center justify-center", own.class)
	}), MoreHorizontalIcon({ class: "size-4" }), el("span", { class: "sr-only" }, "More"));
};
