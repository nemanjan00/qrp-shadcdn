// Ported from ReUI's c-sidebar-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, when, onDispose } from "@nemanjan00/qrp";
import { Button, Card, CardContent, CardHeader, CardTitle, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarMenuSkeleton, SidebarProvider, SidebarSeparator, SidebarTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { AlertCircle, BarChart3, Bookmark, CircleCheck, Database, FileText, Globe, LoaderCircle, Package, Palette, Search, Smartphone, Terminal, X } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// Demo data only: every row links to `href="#"`, so nothing here invents a
// route or an endpoint on the way into someone else's app.
const PINNED = [{
	id: "checkout",
	name: "Checkout API"
}, {
	id: "design-system",
	name: "Design system"
}, {
	id: "status",
	name: "Status page"
}];

// Icons are JSX nodes with a STATIC name per library, which is the shape
// `shadcn add` rewrites when it swaps in whichever icon package the installing
// project already uses.
const PROJECTS = [{
	id: "checkout",
	name: "Checkout API",
	open: 8,
	icon: lucideIcon("package", Package, {
		"aria-hidden": "true"
	})
}, {
	id: "design-system",
	name: "Design system",
	open: 3,
	icon: lucideIcon("palette", Palette, {
		"aria-hidden": "true"
	})
}, {
	id: "edge-cache",
	name: "Edge cache",
	open: 2,
	icon: lucideIcon("globe", Globe, {
		"aria-hidden": "true"
	})
}, {
	id: "growth",
	name: "Growth experiments",
	open: 11,
	icon: lucideIcon("bar-chart-3", BarChart3, {
		"aria-hidden": "true"
	})
}, {
	id: "marketing",
	name: "Marketing site",
	open: 4,
	icon: lucideIcon("file-text", FileText, {
		"aria-hidden": "true"
	})
}, {
	id: "mobile",
	name: "Mobile client",
	open: 6,
	icon: lucideIcon("smartphone", Smartphone, {
		"aria-hidden": "true"
	})
}, {
	id: "payments",
	name: "Payments ledger",
	open: 1,
	icon: lucideIcon("database", Database, {
		"aria-hidden": "true"
	})
}, {
	id: "search",
	name: "Search index",
	open: 5,
	icon: lucideIcon("terminal", Terminal, {
		"aria-hidden": "true"
	})
}];
const RUNS = [{
	id: "r-311",
	label: "Nightly contract tests",
	time: "08:12"
}, {
	id: "r-310",
	label: "Payment webhook replay",
	time: "07:40",
	failed: true
}, {
	id: "r-309",
	label: "Index rebuild",
	time: "06:55"
}, {
	id: "r-308",
	label: "Locale export",
	time: "06:02"
}];

// Pinned rows sit above the filter's reach on purpose: a query that matches
// nothing still leaves a usable panel instead of an empty column.
function PinnedProjects() {
	return SidebarGroup(SidebarGroupLabel("Pinned"), SidebarGroupContent(SidebarMenu(PINNED.map(project => SidebarMenuItem(SidebarMenuButton({
		as: "a",
		href: "#"
	}, lucideIcon("bookmark", Bookmark, {
		"aria-hidden": "true"
	}), el("span", {}, project.name)))))));
}

// One recent run. Glyph and colour both carry the outcome visually, which is
// what makes the row readable without colour vision; neither reaches a screen
// reader, so the `sr-only` word is what does.
function RunRow({
	run
}) {
	return el("div", {
		class: "flex items-center gap-2 text-sm"
	}, run.failed ? lucideIcon("alert-circle", AlertCircle, {
		class: "text-destructive size-3.5 shrink-0",
		"aria-hidden": "true"
	}) : lucideIcon("circle-check", CircleCheck, {
		class: "text-success size-3.5 shrink-0",
		"aria-hidden": "true"
	}), el("span", {
		class: "sr-only"
	}, run.failed ? "Failed" : "Succeeded"), el("span", {
		class: "min-w-0 flex-1 truncate"
	}, run.label), el("span", {
		class: "text-muted-foreground shrink-0 text-xs tabular-nums"
	}, run.time));
}

// The filter field. It boots empty, so the unfiltered list is what a visitor
// sees first, and the clear button only exists while there is something to
// clear rather than sitting there permanently disabled.
//
// Both affordances sit in an InputGroupAddon rather than on top of the input.
// The addon reserves real space in the group and the input's padding follows
// it, so neither the icon nor the clear button can ever overlap typed text the
// way an absolutely positioned overlay would.
function ProjectFilter({
	query,
	onChange
}) {
	/*
	  The form and the `py-0` group are shadcn's own SearchForm shape
	  (blocks/sidebar-05): the form gives Enter somewhere to go instead of
	  submitting the page, and the group lines the field up with the panel's
	  gutter rather than the header's padding.
	*/
	return el("form", {
		onsubmit: event => event.preventDefault()
	}, SidebarGroup({
		class: "py-0"
	}, SidebarGroupContent(InputGroup(InputGroupAddon(lucideIcon("search", Search, {
		"aria-hidden": "true"
	})), InputGroupInput({
		value: query,
		oninput: event => onChange(event.target.value),
		placeholder: "Filter projects",
		"aria-label": "Filter projects"
	}), when(() => query() !== "", () => InputGroupAddon({
		align: "inline-end"
	}, InputGroupButton({
		size: "icon-xs",
		"aria-label": "Clear filter",
		onclick: () => onChange("")
	}, lucideIcon("x", X, {
		"aria-hidden": "true"
	}))))))));
}

// The three states one list can be in. Six skeleton rows is roughly what the
// loaded list runs to, so the panel does not jump height while a refresh is in
// flight, and `aria-busy` tells assistive technology the rows are stale rather
// than gone.
//
// The empty message sits OUTSIDE SidebarMenu. That element is a `ul`, and a
// paragraph is not a permitted child of one.
function ProjectList({
	projects,
	loading,
	query,
	onRefresh
}) {
	return SidebarGroup(SidebarGroupLabel("All projects"), SidebarGroupAction({
		type: "button",
		onclick: onRefresh
	}, lucideIcon("loader-circle", LoaderCircle, {
		class: cn("size-4", () => loading() && "animate-spin"),
		"aria-hidden": "true"
	}), el("span", {
		class: "sr-only"
	}, "Refresh projects")), SidebarGroupContent(SidebarMenu({
		"aria-busy": () => String(loading())
	}, when(loading, () => Array.from({
		length: 6
	}, () => SidebarMenuItem(SidebarMenuSkeleton({
		showIcon: true
	}))), () => list(() => projects().map(project => project.id), id => id, id => {
		const project = PROJECTS.find(entry => entry.id === id);
		return SidebarMenuItem(SidebarMenuButton({
			as: "a",
			href: "#"
		}, project.icon.cloneNode(true), el("span", {}, project.name)), SidebarMenuBadge(project.open));
	}))), when(() => !loading() && projects().length === 0, () => el("p", {
		class: "text-sidebar-foreground/70 px-2 py-6 text-center text-xs"
	}, "No projects match", " ", el("span", {
		class: "text-sidebar-foreground"
	}, query), "."))));
}

// The page beside the panel. The run list is a Card rather than a div with a
// border and a radius, because a literal `rounded-lg` is square in lyra and
// sera and much rounder in maia and luma: only a component resolves the panel
// correctly under all eight styles.
function ProjectOverview() {
	return SidebarInset({
		class: "min-w-0 overflow-hidden"
	}, el("header", {
		class: "flex h-12 shrink-0 items-center gap-2 border-b px-4"
	}, SidebarTrigger({
		class: "-ms-1"
	}), el("h2", {
		class: "truncate text-sm font-medium"
	}, "Checkout API"), el("span", {
		class: "text-muted-foreground ml-auto shrink-0 text-xs"
	}, "Updated 4m ago")), el("div", {
		class: "min-w-0 flex-1 overflow-auto p-4"
	}, Card({
		size: "sm"
	}, CardHeader(CardTitle("Recent runs")), CardContent(el("div", {
		class: "flex flex-col gap-2.5"
	}, RUNS.map(run => RunRow({
		run: run
	})))))));
}

// A filter field, a loading state and an empty state, which is the set a real
// sidebar needs and a demo usually skips.
//
// The visible list is derived during render from the query. Nothing copies the
// result into state, so there is no second source of truth to fall out of step.
//
// The refresh is an event handler, not an effect, so the panel boots LOADED and
// the skeletons are something the reader triggers. That also keeps
// SidebarMenuSkeleton out of the first paint, which matters because it picks a
// random width in a useState initializer and would otherwise differ between the
// server and the client render. The only effect in the file clears the pending
// timer, so a refresh can never land on an unmounted panel.
//
// `collapsible="none"` is the one Sidebar branch with no media query in it, so
// the panel is identical at every frame width. It ignores the open state too,
// which is why no SidebarTrigger appears here.
//
// `min-h-0` beside the height is load-bearing. SidebarProvider ships
// `min-h-svh`, and tailwind-merge only drops it when another `min-h-*` arrives
// with it, so without the pair the example is viewport tall inside its frame.
export default function Pattern() {
	const s = state({
		query: "",
		loading: false
	});
	const pending = { timer: null };
	const stop = () => {
		if (pending.timer) {
			clearTimeout(pending.timer);
			pending.timer = null;
		}
	};
	// The only cleanup in the file: a refresh never lands on a disposed panel.
	onDispose(stop);
	function startRefresh() {
		stop();
		s.loading = true;
		pending.timer = setTimeout(() => {
			pending.timer = null;
			s.loading = false;
		}, 900);
	}
	const visible = () => {
		const needle = s.query.trim().toLowerCase();
		return PROJECTS.filter(project => project.name.toLowerCase().includes(needle));
	};
	return SidebarProvider({
		class: "relative h-dvh min-h-0 w-full overflow-hidden"
	}, Sidebar({
		class: "absolute h-full"
	}, SidebarHeader(ProjectFilter({
		query: () => s.query,
		onChange: value => {
			s.query = value;
		}
	})), SidebarContent({
		role: "navigation",
		"aria-label": "Projects"
	}, PinnedProjects(), SidebarSeparator({
		class: "mx-0"
	}), ProjectList({
		projects: visible,
		loading: () => s.loading,
		query: () => s.query,
		onRefresh: startRefresh
	})), SidebarFooter(SidebarSeparator({
		class: "mx-0"
	}), el("p", {
		class: "text-sidebar-foreground/70 px-2 text-xs"
	}, "Free plan, 8 of 10 projects"), Button({
		variant: "outline",
		size: "sm",
		class: "w-full"
	}, "Upgrade plan"))), ProjectOverview());
}
