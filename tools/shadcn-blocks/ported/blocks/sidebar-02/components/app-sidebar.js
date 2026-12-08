// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block sidebar-02: sidebar-02/components/app-sidebar.tsx.
import { Collapsible, CollapsibleContent, CollapsibleTrigger, Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarRail } from "@nemanjan00/qrp-shadcdn";
import { ChevronRight as LucideChevronRight } from "lucide";
import { lucideIcon } from "../../../lib/lucide.js";
import { SearchForm } from "./search-form.js";
import { VersionSwitcher } from "./version-switcher.js";
// This is sample data.
const data = {
	versions: ["1.0.1", "1.1.0-alpha", "2.0.0-beta1"],
	navMain: [{
		title: "Getting Started",
		url: "#",
		items: [{
			title: "Installation",
			url: "#"
		}, {
			title: "Project Structure",
			url: "#"
		}]
	}, {
		title: "Build Your Application",
		url: "#",
		items: [{
			title: "Routing",
			url: "#"
		}, {
			title: "Data Fetching",
			url: "#",
			isActive: true
		}, {
			title: "Rendering",
			url: "#"
		}, {
			title: "Caching",
			url: "#"
		}, {
			title: "Styling",
			url: "#"
		}, {
			title: "Optimizing",
			url: "#"
		}, {
			title: "Configuring",
			url: "#"
		}, {
			title: "Testing",
			url: "#"
		}, {
			title: "Authentication",
			url: "#"
		}, {
			title: "Deploying",
			url: "#"
		}, {
			title: "Upgrading",
			url: "#"
		}, {
			title: "Examples",
			url: "#"
		}]
	}, {
		title: "API Reference",
		url: "#",
		items: [{
			title: "Components",
			url: "#"
		}, {
			title: "File Conventions",
			url: "#"
		}, {
			title: "Functions",
			url: "#"
		}, {
			title: "next.config.js Options",
			url: "#"
		}, {
			title: "CLI",
			url: "#"
		}, {
			title: "Edge Runtime",
			url: "#"
		}]
	}, {
		title: "Architecture",
		url: "#",
		items: [{
			title: "Accessibility",
			url: "#"
		}, {
			title: "Fast Refresh",
			url: "#"
		}, {
			title: "Next.js Compiler",
			url: "#"
		}, {
			title: "Supported Browsers",
			url: "#"
		}, {
			title: "Turbopack",
			url: "#"
		}]
	}, {
		title: "Community",
		url: "#",
		items: [{
			title: "Contribution Guide",
			url: "#"
		}]
	}]
};
export function AppSidebar({
	...props
} = {}) {
	return Sidebar({
		...props
	}, SidebarHeader(VersionSwitcher({
		versions: data.versions,
		defaultVersion: data.versions[0]
	}), SearchForm()), SidebarContent({
		class: "gap-0"
	}, data.navMain.map(item => Collapsible({
		title: item.title,
		defaultOpen: true,
		class: "group/collapsible"
	}, SidebarGroup(// `<SidebarGroupLabel asChild><CollapsibleTrigger>`: the trigger adopts the
	// label, rendered as a button.
		CollapsibleTrigger(SidebarGroupLabel({
			as: "button",
			type: "button",
			class: "group/label text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
		}, item.title, " ", lucideIcon("chevron-right", LucideChevronRight, {
			class: "ml-auto transition-transform group-data-[state=open]/collapsible:rotate-90"
		}))), CollapsibleContent(SidebarGroupContent(SidebarMenu(item.items.map(item => SidebarMenuItem(SidebarMenuButton({
			as: "a",
			isActive: item.isActive,
			href: item.url
		}, item.title)))))))))), SidebarRail());
}