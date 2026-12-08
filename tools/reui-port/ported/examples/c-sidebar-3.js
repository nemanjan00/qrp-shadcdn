// Ported from ReUI's c-sidebar-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, when, untracked } from "@nemanjan00/qrp";
import { Collapsible, CollapsibleContent, CollapsibleTrigger, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInput, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub, SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider, cn } from "@nemanjan00/qrp-shadcdn";
import { ChevronRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const SECTIONS = [{
	id: "start",
	label: "Getting started",
	items: [{
		id: "install",
		label: "Installation"
	}, {
		id: "structure",
		label: "Project structure"
	}, {
		id: "theming",
		label: "Theming"
	}]
}, {
	id: "components",
	label: "Components",
	items: [{
		id: "sidebar",
		label: "Sidebar",
		children: [{
			id: "anatomy",
			label: "Anatomy",
			isActive: true
		}, {
			id: "collapsing",
			label: "Collapsing"
		}, {
			id: "sub-menus",
			label: "Sub-menus"
		}]
	}, {
		id: "data-grid",
		label: "Data grid",
		children: [{
			id: "columns",
			label: "Columns"
		}, {
			id: "row-selection",
			label: "Row selection"
		}, {
			id: "virtualisation",
			label: "Virtualisation"
		}]
	}, {
		id: "filters",
		label: "Filters",
		children: [{
			id: "operators",
			label: "Operators"
		}, {
			id: "async-options",
			label: "Async options"
		}]
	}, {
		id: "calendar",
		label: "Calendar"
	}]
}, {
	id: "api",
	label: "API reference",
	items: [{
		id: "provider",
		label: "Provider props",
		children: [{
			id: "open-state",
			label: "Open state"
		}, {
			id: "widths",
			label: "Widths"
		}]
	}, {
		id: "hooks",
		label: "Hooks",
		children: [{
			id: "use-sidebar",
			label: "useSidebar"
		}]
	}, {
		id: "tokens",
		label: "CSS variables"
	}]
}];
function matches(label, query) {
	return label.toLowerCase().includes(query);
}

// A parent that matches keeps all of its children, so searching "sidebar"
// still shows the whole page tree under it. A parent that does not match
// survives only through the children that do, and drops out when none are
// left. Both cases are computed during render, never mirrored into state.
function filterItems(items, query) {
	if (!query) {
		return items;
	}
	return items.map(item => matches(item.label, query) ? item : {
		...item,
		children: item.children?.filter(child => matches(child.label, query))
	}).filter(item => matches(item.label, query) || (item.children?.length ?? 0) > 0);
}

// The ReUI mark, the same path data the App Shell Pro blocks use. An inline
// SVG on `currentColor` rather than an <img> or an icon-package import: it
// ships inside the example, needs no asset and recolours with the panel.
function BrandMark({
	class: className
} = {}) {
	return el("span", {
		"aria-hidden": "true",
		class: cn("bg-sidebar-primary text-sidebar-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-md", className)
	}, el("svg", {
		viewBox: "25.5002 25.1352 50 50",
		fill: "none",
		xmlns: "http://www.w3.org/2000/svg",
		class: "size-3"
	}, el("circle", {
		cx: "70.634",
		cy: "29.8334",
		r: "4.69799",
		fill: "currentColor"
	}), el("path", {
		"fill-rule": "evenodd",
		"clip-rule": "evenodd",
		d: "M25.668 57.0144V29.8332C25.668 27.2386 27.7713 25.1352 30.366 25.1352C32.9606 25.1352 35.0639 27.2386 35.0639 29.8332V57.0144C35.0639 61.833 38.9702 65.7392 43.7888 65.7392H57.2116C62.0302 65.7392 65.9364 61.833 65.9364 57.0144V43.7258C65.9364 41.1312 68.0398 39.0278 70.6344 39.0278C73.229 39.0278 75.3324 41.1312 75.3324 43.7258V57.0144C75.3324 67.0222 67.2194 75.1352 57.2116 75.1352H43.7888C33.7809 75.1352 25.668 67.0222 25.668 57.0144Z",
		fill: "currentColor"
	})));
}

// The chevron turns from the row's open state (a thunk) rather than from an
// open-state data attribute.
function Chevron({
	open
}) {
	return lucideIcon("chevron-right", ChevronRight, {
		class: cn("ml-auto size-4 shrink-0 opacity-60 transition-transform duration-200", () => open() && "rotate-90"),
		"aria-hidden": "true"
	});
}

// A page, or a page with a sub-tree under it. The open state is seeded from
// whichever child is current, so the active trail is already expanded on the
// first paint.
//
// `item` is a thunk: filtering hands the row a copy of its page with only the
// matching children, while the row (and its open state) stays. Whether a page
// has a tree never changes with the filter, so `original` decides the shape.
//
// SidebarMenuButton truncates `[&>span:last-child]` only, and on a disclosure
// row the last child is the chevron. The label therefore has to ask for
// `min-w-0 flex-1 truncate` itself.
function DocsNavItem({
	original,
	item,
	forceOpen
}) {
	if (!original.children || original.children.length === 0) {
		return SidebarMenuItem(SidebarMenuButton({
			as: "a",
			href: "#",
			isActive: original.isActive
		}, el("span", {}, original.label)));
	}
	// Seeded from the row as first rendered: a row mounted under a filter
	// starts from the children that survived it, as React's initializer does.
	const s = state({
		open: (untracked(item).children || []).some(child => child.isActive)
	});
	const expanded = () => forceOpen() || s.open;
	return SidebarMenuItem(SidebarMenuButton({
		type: "button",
		onclick: () => {
			s.open = !s.open;
		},
		"aria-expanded": () => String(expanded()),
		"aria-controls": `docs-sub-${original.id}`
	}, el("span", {
		class: "min-w-0 flex-1 truncate"
	}, original.label), Chevron({
		open: expanded
	})), when(expanded, () => SidebarMenuSub({
		id: `docs-sub-${original.id}`
	}, list(() => (item().children || []).map(child => child.id), id => id, id => {
		const child = original.children.find(entry => entry.id === id);
		return SidebarMenuSubItem(SidebarMenuSubButton({
			as: "a",
			href: "#",
			isActive: child.isActive
		}, el("span", {}, child.label)));
	}))));
}

// A section, collapsible from its own label: a Collapsible wrapping the
// SidebarGroup, the label rendered AS the trigger, and the body in
// CollapsibleContent.
//
// Controlled rather than `defaultOpen`, because the filter field also forces a
// section open: while it has text in it every surviving section is expanded, so
// a match can never hide behind a collapsed heading.
//
// <SidebarGroupLabel asChild><CollapsibleTrigger>: Radix renders one button
// that keeps the label's slot and classes. Here the label is that button and
// CollapsibleTrigger marks it (qrp-shadcdn's asChild keeps the child's slot).
// `text-start` on the name keeps it left in a <button>.
function DocsSection({
	section,
	items,
	filtering
}) {
	const s = state({
		open: section.items.some(item => item.isActive || item.children?.some(child => child.isActive))
	});
	const expanded = () => filtering() || s.open;
	const itemById = id => () => items().find(item => item.id === id);
	return Collapsible({
		open: expanded,
		onOpenChange: value => {
			s.open = value;
		}
	}, SidebarGroup(CollapsibleTrigger(SidebarGroupLabel({
		as: "button",
		type: "button",
		class: "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground w-full"
	}, el("span", {
		class: "min-w-0 flex-1 truncate text-start"
	}, section.label), Chevron({
		open: expanded
	}))), CollapsibleContent(SidebarGroupContent(SidebarMenu(list(() => items().map(item => item.id), id => id, id => DocsNavItem({
		original: section.items.find(entry => entry.id === id),
		item: itemById(id),
		forceOpen: filtering
	})))))));
}

// Two levels of disclosure in one panel: sections that collapse from their own
// label, and a SidebarMenuSub tree under any page that has one.
//
// The filter field owns the only other piece of state. Everything it affects,
// which sections survive, which pages survive and which trees are forced open,
// is derived from it during render, so there is nothing to keep in sync.
//
// `collapsible="none"` is the one Sidebar branch with no media query in it, so
// the panel is identical at every frame width. It also ignores the open state
// entirely, which is why no SidebarTrigger appears here: it would toggle
// something this branch never reads.
//
// `min-h-0` beside the height is load-bearing. SidebarProvider ships
// `min-h-svh`, and tailwind-merge only drops it when another `min-h-*` arrives
// with it, so without the pair the example is viewport tall inside its frame.
// Rows are keyed by id strings: a list() row proxies an object item and merges
// a changed copy into it, which would write the filtered children back into
// SECTIONS.
export default function Pattern() {
	const s = state({
		query: ""
	});
	const needle = () => s.query.trim().toLowerCase();
	const filtering = () => needle() !== "";
	const itemsOf = section => () => filterItems(section.items, needle());
	const visible = () => SECTIONS.filter(section => itemsOf(section)().length > 0);
	return SidebarProvider({
		class: "h-dvh min-h-0 w-full overflow-hidden"
	}, Sidebar({
		collapsible: "none"
	}, SidebarHeader(el("div", {
		class: "flex items-center gap-2"
	}, BrandMark(), el("span", {
		class: "truncate text-sm font-medium"
	}, "ReUI Docs"), el("span", {
		class: "text-sidebar-foreground/70 ml-auto shrink-0 text-xs"
	}, "v2.8")), el("label", {
		for: "docs-search",
		class: "sr-only"
	}, "Search the documentation"), SidebarInput({
		id: "docs-search",
		value: () => s.query,
		oninput: event => {
			s.query = event.target.value;
		},
		placeholder: "Search docs"
	})), SidebarContent({
		role: "navigation",
		"aria-label": "Documentation"
	}, list(() => visible().map(section => section.id), id => id, id => {
		const section = SECTIONS.find(entry => entry.id === id);
		return DocsSection({
			section,
			items: itemsOf(section),
			filtering
		});
	}), when(() => visible().length === 0, () => el("p", {
		class: "text-sidebar-foreground/70 px-4 py-6 text-center text-xs"
	}, "No pages match", " ", el("span", {
		class: "text-sidebar-foreground"
	}, () => s.query), ".")))), SidebarInset({
		class: "min-w-0 overflow-auto"
	}, el("article", {
		class: "mx-auto w-full max-w-2xl px-6 py-6"
	}, el("h1", {
		class: "text-xl font-semibold tracking-tight"
	}, "Sidebar anatomy"), el("p", {
		class: "text-muted-foreground mt-2 text-sm"
	}, "A sidebar is a provider, a panel and the inset beside it. The provider owns the open state and the widths, the panel owns the navigation, and the inset is the page the reader came for."), el("h2", {
		class: "mt-6 text-base font-medium"
	}, "Where the parts go"), el("p", {
		class: "text-muted-foreground mt-2 text-sm"
	}, "Header and footer are pinned; only the content between them scrolls. Groups carry the labels, menus carry the rows, and a sub-menu nests one level under the row that owns it."), el("p", {
		class: "text-muted-foreground mt-2 text-sm"
	}, "Keep the panel to one job. A tree that needs three levels of indentation usually wants a page of its own."), el("ul", {
		class: "text-muted-foreground mt-4 flex list-disc flex-col gap-1.5 ps-5 text-sm"
	}, el("li", {}, "One landmark per panel, labelled for screen readers."), el("li", {}, "Every disclosure reports aria-expanded and what it controls."), el("li", {}, "The current page is marked once, at the deepest level.")))));
}
