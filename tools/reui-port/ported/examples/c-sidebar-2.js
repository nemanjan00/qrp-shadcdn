// Ported from ReUI's c-sidebar-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { Activity, BarChart3, Database, Globe, Inbox, LayoutDashboard, Rocket, Settings, ShieldCheck, Zap } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// Each icon is a JSX node whose per-library names are STATIC literals. That is
// the shape `shadcn add` rewrites when it swaps the icon package, so an
// interpolated value would leave it nothing to rewrite.
const NAV = [{
	id: "overview",
	label: "Overview",
	icon: lucideIcon("layout-dashboard", LayoutDashboard, {
		"aria-hidden": "true"
	})
}, {
	id: "inbox",
	label: "Inbox",
	badge: 12,
	icon: lucideIcon("inbox", Inbox, {
		"aria-hidden": "true"
	})
}, {
	id: "deployments",
	label: "Deployments",
	isActive: true,
	icon: lucideIcon("rocket", Rocket, {
		"aria-hidden": "true"
	})
}, {
	id: "monitoring",
	label: "Monitoring",
	icon: lucideIcon("activity", Activity, {
		"aria-hidden": "true"
	})
}, {
	id: "analytics",
	label: "Analytics",
	icon: lucideIcon("bar-chart-3", BarChart3, {
		"aria-hidden": "true"
	})
}, {
	id: "audit",
	label: "Audit log",
	icon: lucideIcon("shield-check", ShieldCheck, {
		"aria-hidden": "true"
	})
}, {
	id: "settings",
	label: "Settings",
	icon: lucideIcon("settings", Settings, {
		"aria-hidden": "true"
	})
}];
const MONITORS = [{
	id: "edge",
	label: "Edge network",
	value: "99.99%",
	icon: lucideIcon("globe", Globe, {
		class: "text-muted-foreground size-4 shrink-0",
		"aria-hidden": "true"
	})
}, {
	id: "webhooks",
	label: "Webhook delivery",
	value: "42ms p95",
	icon: lucideIcon("zap", Zap, {
		class: "text-muted-foreground size-4 shrink-0",
		"aria-hidden": "true"
	})
}, {
	id: "jobs",
	label: "Background jobs",
	value: "12 queued",
	icon: lucideIcon("database", Database, {
		class: "text-muted-foreground size-4 shrink-0",
		"aria-hidden": "true"
	})
}];

// The rail itself. Two things the primitive already handles, so nothing here
// has to: the button clips its own label at a 3rem width instead of removing
// it, so the accessible name survives the collapse, and SidebarMenuBadge
// carries `group-data-[collapsible=icon]:hidden`, so counts disappear with the
// labels rather than stacking on top of an icon.
//
// `tooltip` is the other half of that bargain. The primitive renders it with
// `hidden` until `state` is collapsed, so it costs nothing while the labels
// are on screen and becomes the only name a mouse user sees once they are not.
function RailNav() {
	return SidebarGroup(SidebarGroupLabel("Platform"), SidebarGroupContent(SidebarMenu(NAV.map(item => SidebarMenuItem(SidebarMenuButton({
		as: "a",
		href: "#",
		isActive: item.isActive,
		tooltip: item.label
	}, item.icon, el("span", {}, item.label)), item.badge ? SidebarMenuBadge(item.badge) : null)))));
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

// The mark is BrandMark, the same inline SVG the other sidebar examples carry,
// scaled at the call site from its 24px default to the 32px tile sidebar-08
// gives a `size="lg"` header row.
//
// `size="lg"` is what makes that tile survive the collapse: every menu button
// is forced to `size-8` on the rail, and large is the one size that zeroes the
// padding there in all eight styles, so a 32px tile fills it exactly.
// `group-data-[collapsible=icon]:sr-only` on the name block is the other half.
// It leaves the flex line, and takes the 8px gap with it, while keeping the
// button's accessible name, so the tile is the only child left and sits on the
// rail's axis with nothing needed to centre it.
function BrandButton() {
	return SidebarMenu(SidebarMenuItem(SidebarMenuButton({
		size: "lg",
		tooltip: "ReUI Labs",
		as: "a",
		href: "#"
	}, BrandMark({
		class: "size-8 rounded-lg [&>svg]:size-4"
	}), el("span", {
		class: "grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:sr-only"
	}, el("span", {
		class: "truncate text-sm font-medium"
	}, "ReUI Labs"), el("span", {
		class: "text-sidebar-foreground/70 truncate text-xs"
	}, "Production")))));
}

// The same collapsed-rail treatment as the brand mark, with the avatar sized
// to match it. Avatar's default is 32px, which is both what sidebar-07's
// footer row uses and what fills the collapsed button edge to edge.
function AccountButton() {
	return SidebarMenu(SidebarMenuItem(SidebarMenuButton({
		size: "lg",
		tooltip: "Nadia Rahman",
		as: "a",
		href: "#"
	}, Avatar(AvatarImage({
		src: "https://github.com/shadcn.png",
		alt: ""
	}), AvatarFallback("NR")), el("span", {
		class: "grid min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:sr-only"
	}, el("span", {
		class: "truncate text-sm font-medium"
	}, "Nadia Rahman"), el("span", {
		class: "text-sidebar-foreground/70 truncate text-xs"
	}, "Owner")))));
}

// A rail that collapses to icons, and the two controls that drive it.
//
// The collapsed width is the provider's own `--sidebar-width-icon` (3rem), and
// the open state lives in SidebarProvider, so nothing here mirrors it: both
// controls call the same context.
//
// SidebarTrigger sits in the inset rather than in the panel because it is the
// only control that survives both branches. shadcn's Sidebar renders its
// desktop rail behind `hidden md:block` and swaps to a Sheet under 768px, and
// SidebarRail is `sm:flex` against that desktop wrapper, so on a narrow frame
// the trigger in the header is what opens the navigation at all.
//
// `min-h-0` beside the height is load-bearing. SidebarProvider ships
// `min-h-svh`, and tailwind-merge only drops it when another `min-h-*` arrives
// with it, so without the pair this shell is viewport tall wherever it lands.
//
// `absolute h-full` on the Sidebar is the other half of that. The desktop
// branch's panel ships `fixed inset-y-0 h-svh`, and a fixed box ignores both
// the height above and the ancestor's overflow, so it would size and position
// against the VIEWPORT and paint down the page beside a 468px shell. The
// className lands on that container and tailwind-merge swaps both groups, and
// `relative` on the provider is what the panel then measures itself against.
// The mobile branch is untouched: it renders a Sheet and never forwards
// className to it.
export default function Pattern() {
	return SidebarProvider({
		class: "relative h-dvh min-h-0 w-full overflow-hidden"
	}, Sidebar({
		collapsible: "icon",
		class: "absolute h-full"
	}, SidebarHeader(BrandButton()), SidebarContent({
		role: "navigation",
		"aria-label": "Primary"
	}, RailNav()), SidebarFooter(AccountButton()), SidebarRail()), SidebarInset({
		class: "min-w-0 overflow-hidden"
	}, el("header", {
		class: "flex h-12 shrink-0 items-center gap-2 border-b px-3"
	}, SidebarTrigger(), el("h2", {
		class: "truncate text-sm font-medium"
	}, "Deployments"), Button({
		variant: "outline",
		size: "sm",
		class: "ml-auto"
	}, "New deploy")), el("div", {
		class: "min-w-0 flex-1 overflow-auto p-4"
	}, el("p", {
		class: "text-muted-foreground max-w-prose text-sm"
	}, "Every deploy runs against the edge network first. Collapse the rail with the panel button or the strip on its edge, and the labels give way to tooltips."), el("dl", {
		class: "mt-4 flex flex-col gap-3"
	}, MONITORS.map(monitor => el("div", {
		class: "flex items-center gap-2 text-sm"
	}, el("dt", {
		class: "flex min-w-0 flex-1 items-center gap-2"
	}, monitor.icon, el("span", {
		class: "truncate"
	}, monitor.label)), el("dd", {
		class: "shrink-0 tabular-nums"
	}, monitor.value)))))));
}
