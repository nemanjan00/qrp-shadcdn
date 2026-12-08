// Ported from ReUI's c-sidebar-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupAction, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuAction, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { BookOpen, Bug, Eye, GitPullRequestArrow, ListChecks, MessageSquare, MoreHorizontal, Paperclip, Rocket, UserPlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// Demo data only: every link is `href="#"` and the faces come from the fixed
// set of photo ids this registry already ships, so nothing here points at a
// real person or an invented endpoint.
const ASSIGNEES = [{
	id: "mara",
	name: "Mara Ellison",
	initials: "ME",
	avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80"
}, {
	id: "tobias",
	name: "Tobias Reiner",
	initials: "TR",
	avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80"
}, {
	id: "priya",
	name: "Priya Raman",
	initials: "PR",
	avatar: "https://images.unsplash.com/photo-1543299750-19d1d6297053?w=96&h=96&dpr=2&q=80"
}];

// Icons are JSX nodes carrying a STATIC name per library, which is the shape
// `shadcn add` rewrites when it swaps the icon package for the one the
// installing project already uses.
const LINKED = [{
	id: "subtasks",
	label: "Sub-tasks",
	count: 6,
	icon: lucideIcon("list-checks", ListChecks, {
		"aria-hidden": "true"
	})
}, {
	id: "pull-requests",
	label: "Pull requests",
	count: 2,
	icon: lucideIcon("git-pull-request-arrow", GitPullRequestArrow, {
		"aria-hidden": "true"
	})
}, {
	id: "incidents",
	label: "Incidents",
	count: 1,
	icon: lucideIcon("bug", Bug, {
		"aria-hidden": "true"
	})
}, {
	id: "docs",
	label: "Docs",
	count: 3,
	icon: lucideIcon("book-open", BookOpen, {
		"aria-hidden": "true"
	})
}];
const ACTIVITY = [{
	id: "review",
	label: "Priya requested changes",
	time: "2h",
	icon: lucideIcon("message-square", MessageSquare, {
		"aria-hidden": "true"
	})
}, {
	id: "deploy",
	label: "Deployed to staging",
	time: "5h",
	icon: lucideIcon("rocket", Rocket, {
		"aria-hidden": "true"
	})
}, {
	id: "assigned",
	label: "Mara took ownership",
	time: "Yesterday",
	icon: lucideIcon("user-plus", UserPlus, {
		"aria-hidden": "true"
	})
}];

// One person, with a row menu. `showOnHover` only hides the action from `md`
// up, so on a touch-width frame it stays visible, which is what makes the row
// usable without a hover state at all.
//
// The menu opens to the LEFT because the panel is flush against the right edge
// of the frame and a right-side popup would have nowhere to go.
function AssigneeRow({
	assignee
}) {
	return SidebarMenuItem(SidebarMenuButton({
		as: "a",
		href: "#"
	}, Avatar({
		size: "sm"
	}, AvatarImage({
		src: assignee.avatar,
		alt: ""
	}), AvatarFallback(assignee.initials)), el("span", {}, assignee.name)), DropdownMenu(DropdownMenuTrigger({
		"data-slot": "dropdown-menu-trigger"
	}, SidebarMenuAction({
		showOnHover: true,
		"aria-label": `Actions for ${assignee.name}`
	}, lucideIcon("more-horizontal", MoreHorizontal, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		side: "left",
		align: "start"
	}, DropdownMenuGroup(DropdownMenuItem("Make owner"), DropdownMenuItem("Notify")), DropdownMenuSeparator(), DropdownMenuGroup(DropdownMenuItem({
		variant: "destructive"
	}, "Remove")))));
}

// The inspector itself. SidebarMenuBadge stays a SIBLING of the button rather
// than a child: radix's `asChild` moves every child inside the anchor, and the
// two twins would then ship different DOM for the same panel.
//
// In the activity rows the timestamp is the last span, and the menu button
// applies `truncate` to whichever span comes last. Giving the timestamp
// `shrink-0` and the label `min-w-0 flex-1` puts the ellipsis back on the text
// that actually needs one.
//
// `absolute h-full` is what keeps the panel inside the example. This is the
// desktop branch, whose container ships `fixed inset-y-0 h-svh`, and a fixed
// box neither reads the provider's height nor is clipped by its
// overflow-hidden, so it would be window tall against the right edge of the
// page. The className lands on that container and tailwind-merge swaps both
// groups; the provider's `relative` is what it then measures against, and its
// overflow-hidden is what finally clips the off-canvas slide to the example.
function Inspector() {
	return Sidebar({
		side: "right",
		variant: "floating",
		collapsible: "offcanvas",
		class: "absolute h-full"
	}, SidebarHeader(el("div", {
		class: "flex items-center gap-2"
	}, el("span", {
		class: "truncate text-sm font-medium"
	}, "Details"), Badge({
		variant: "warning-light",
		class: "ml-auto shrink-0"
	}, "In review"))), SidebarContent({
		role: "complementary",
		"aria-label": "Issue details"
	}, SidebarGroup(SidebarGroupLabel("Assignees"), SidebarGroupAction({
		type: "button"
	}, lucideIcon("user-plus", UserPlus, {
		"aria-hidden": "true"
	}), el("span", {
		class: "sr-only"
	}, "Add assignee")), SidebarGroupContent(SidebarMenu(ASSIGNEES.map(assignee => AssigneeRow({
		assignee: assignee
	}))))), SidebarGroup(SidebarGroupLabel("Linked work"), SidebarGroupContent(SidebarMenu(LINKED.map(entry => SidebarMenuItem(SidebarMenuButton({
		as: "a",
		href: "#"
	}, entry.icon, el("span", {}, entry.label)), SidebarMenuBadge(entry.count)))))), SidebarGroup(SidebarGroupLabel("Activity"), SidebarGroupContent(SidebarMenu(ACTIVITY.map(entry => SidebarMenuItem(SidebarMenuButton({
		as: "a",
		href: "#"
	}, entry.icon, el("span", {
		class: "min-w-0 flex-1 truncate"
	}, entry.label), el("span", {
		class: "text-sidebar-foreground/60 shrink-0 text-xs"
	}, entry.time)))))))), SidebarFooter(Button({
		variant: "outline",
		size: "sm",
		class: "w-full"
	}, "Open in board")));
}

// The record the panel describes. `min-w-0` matters here: the inset is
// `w-full flex-1`, so without it a long title would grow the flex item and
// shove the inspector off the frame instead of wrapping.
function IssueView() {
	return SidebarInset({
		class: "min-w-0 overflow-hidden"
	}, el("header", {
		class: "flex h-12 shrink-0 items-center gap-2 border-b px-4"
	}, el("span", {
		class: "text-muted-foreground shrink-0 text-xs font-medium tabular-nums"
	}, "ENG-2481"), Button({
		variant: "outline",
		size: "sm",
		class: "ml-auto"
	}, "Share"), SidebarTrigger()), el("div", {
		class: "min-w-0 flex-1 overflow-auto px-4 py-4"
	}, el("h1", {
		class: "text-base font-medium"
	}, "Retry failed webhook deliveries"), el("p", {
		class: "text-muted-foreground mt-2 max-w-prose text-sm"
	}, "Deliveries that fail on a 5xx are dropped after the first attempt, so a customer whose endpoint restarts during a deploy never sees the event again."), el("p", {
		class: "text-muted-foreground mt-2 max-w-prose text-sm"
	}, "Queue the failures and retry them with a backoff, then surface the attempt count on the delivery record."), el("div", {
		class: "mt-4 flex flex-wrap gap-2"
	}, Button({
		variant: "ghost",
		size: "sm"
	}, lucideIcon("message-square", MessageSquare, {
		"aria-hidden": "true"
	}), "Comment"), Button({
		variant: "ghost",
		size: "sm"
	}, lucideIcon("paperclip", Paperclip, {
		"aria-hidden": "true"
	}), "Attach"), Button({
		variant: "ghost",
		size: "sm"
	}, lucideIcon("eye", Eye, {
		"aria-hidden": "true"
	}), "Watch"))));
}

// The same parts doing a second job: a right-hand inspector beside the record
// it describes, rather than a navigation panel.
//
// The children are in INSET-FIRST order, and that is what puts the panel on
// the right. `side="right"` only decides which edge the fixed container pins
// to; the space it occupies comes from a spacer rendered in flex order, so a
// Sidebar written before the inset would reserve its column on the left.
//
// `variant="floating"` draws its own chrome, a padded container with a ring
// and a radius that every style resolves for itself, so there is nothing here
// to hand-roll a border or a corner for.
//
// `collapsible="offcanvas"` means the panel can be entirely gone, so
// SidebarTrigger in the inset header is what brings it back. SidebarRail is
// left out rather than unavailable: it ships `tabIndex={-1}` and `sm:flex`, so
// it would add a second control for the one toggle that only a mouse on a wide
// frame can reach. Under 768px shadcn's Sidebar swaps to a Sheet and that same
// trigger opens it.
//
// `min-h-0` beside the height is load-bearing. SidebarProvider ships
// `min-h-svh`, and tailwind-merge only drops it when another `min-h-*` arrives
// with it, so without the pair the example is viewport tall inside its frame.
export default function Pattern() {
	return SidebarProvider({
		class: "relative h-dvh min-h-0 w-full overflow-hidden"
	}, IssueView(), Inspector());
}
