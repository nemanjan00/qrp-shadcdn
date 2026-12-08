// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block dashboard-01: dashboard-01/page.tsx.
import { el } from "@nemanjan00/qrp";
import { SidebarInset, SidebarProvider } from "@nemanjan00/qrp-shadcdn";
import { AppSidebar } from "./components/app-sidebar.js";
import { ChartAreaInteractive } from "./components/chart-area-interactive.js";
import { DataTable } from "./components/data-table.js";
import { SectionCards } from "./components/section-cards.js";
import { SiteHeader } from "./components/site-header.js";
// The rows ship as JSON next to the block, as in shadcn (bundlers import JSON).
import data from "./data.json";
export default function Page() {
	return SidebarProvider({
		style: {
			"--sidebar-width": "calc(var(--spacing) * 72)",
			"--header-height": "calc(var(--spacing) * 12)"
		}
	}, AppSidebar({
		variant: "inset"
	}), SidebarInset(SiteHeader(), el("div", {
		class: "flex flex-1 flex-col"
	}, el("div", {
		class: "@container/main flex flex-1 flex-col gap-2"
	}, el("div", {
		class: "flex flex-col gap-4 py-4 md:gap-6 md:py-6"
	}, SectionCards(), el("div", {
		class: "px-4 lg:px-6"
	}, ChartAreaInteractive()), DataTable({
		data: data
	}))))));
}