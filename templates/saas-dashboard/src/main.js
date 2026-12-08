// SaaS dashboard: qrp-shadcdn's Sidebar app shell around dashboard blocks.
// The nav switches the main area between views with a qrp `when()`.
import { el, mount, state, when } from "@nemanjan00/qrp";
import { Separator, Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, Toaster } from "@nemanjan00/qrp-shadcdn";
import { Bot, ChartLine, Hexagon, LayoutDashboard, Settings, Users } from "lucide";
import { icons } from "@blocks/lib/lucide.js";
import Navbar from "@blocks/navbar-02.js";
import Onboarding from "@blocks/onboarding-01.js";
import Stats from "@blocks/stats-01.js";
import Analytics from "@blocks/solution-analytics-01.js";
import Accounts from "@blocks/data-grid-advanced-01.js";
import Usage from "@blocks/ai-usage-01.js";
import Agents from "@blocks/agent-activity-02.js";
import Notifications from "@blocks/card-02.js";
import Activity from "@blocks/list-02.js";
import "./style.css";

const I = icons({ Bot, ChartLine, Hexagon, LayoutDashboard, Settings, Users });
const VIEWS = {
	overview: { title: "Overview", icon: I.LayoutDashboard, render: () => [Onboarding(), Stats(), el("div", { class: "grid gap-4 xl:grid-cols-[2fr_1fr] [&>*]:min-w-0" }, Analytics(), Activity())] },
	accounts: { title: "Accounts", icon: I.Users, render: () => [Accounts()] },
	ai: { title: "AI usage", icon: I.Bot, render: () => [Usage(), Agents()] },
	reports: { title: "Reports", icon: I.ChartLine, render: () => [Analytics()] },
	settings: { title: "Settings", icon: I.Settings, render: () => [Notifications()] }
};

const App = () => {
	const ui = state({ view: "overview" });
	const nav = Object.entries(VIEWS).map(([id, view]) => SidebarMenuItem(SidebarMenuButton({
		isActive: () => ui.view === id,
		tooltip: view.title,
		onclick: () => {
			ui.view = id;
		}
	}, view.icon(), el("span", {}, view.title))));
	return SidebarProvider(
		Sidebar({ collapsible: "icon" },
			SidebarHeader(SidebarMenu(SidebarMenuItem(SidebarMenuButton({ size: "lg" },
				el("div", { class: "flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground" }, I.Hexagon({ class: "size-4" })),
				el("div", { class: "grid flex-1 text-left text-sm leading-tight" }, el("span", { class: "truncate font-medium" }, "Acme Inc"), el("span", { class: "truncate text-xs" }, "Team plan")))))),
			SidebarContent(SidebarGroup(SidebarGroupLabel("Workspace"), SidebarMenu(nav))),
			SidebarFooter(el("p", { class: "px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden" }, "v3.2 · all systems normal")),
			SidebarRail()),
		SidebarInset(
			el("div", { class: "flex items-center gap-2 border-b pl-2" }, SidebarTrigger(), Separator({ orientation: "vertical", class: "h-4" }), el("div", { class: "min-w-0 flex-1" }, Navbar())),
			el("main", { class: "flex flex-col gap-2 py-2 [&>section]:max-w-none" },
				when(() => ui.view, (view) => el("div", { class: "flex flex-col gap-2" }, VIEWS[view].render())))),
		Toaster());
};

mount(document.getElementById("app"), App);
