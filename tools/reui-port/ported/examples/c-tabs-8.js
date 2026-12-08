// Ported from ReUI's c-tabs-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, Tabs, TabsContent, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { CheckSquare as LucideCheckSquare, FileText as LucideFileText, Folder as LucideFolder, Users as LucideUsers } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return el("div", {
		class: "flex w-full max-w-lg flex-col gap-6"
	}, Tabs({
		defaultValue: "projects",
		orientation: "vertical",
		class: "gap-5"
	}, TabsList({
		variant: "line",
		class: "w-48 shrink-0"
	}, TabsTrigger({
		value: "projects",
		class: "justify-start gap-2"
	}, lucideIcon("folder", LucideFolder, {
		class: "size-4"
	}), "Projects", Badge({
		variant: "secondary",
		size: "sm",
		class: "ml-auto"
	}, "8")), TabsTrigger({
		value: "tasks",
		class: "justify-start gap-2"
	}, lucideIcon("check-square", LucideCheckSquare, {
		class: "size-4"
	}), "Tasks", Badge({
		variant: "primary-light",
		size: "sm",
		class: "ml-auto"
	}, "24")), TabsTrigger({
		value: "team",
		class: "justify-start gap-2"
	}, lucideIcon("users", LucideUsers, {
		class: "size-4"
	}), "Team"), TabsTrigger({
		value: "reports",
		class: "justify-start gap-2"
	}, lucideIcon("file-text", LucideFileText, {
		class: "size-4"
	}), "Reports")), TabsContent({
		value: "projects"
	}, Card(CardContent(el("h3", {
		class: "text-foreground mb-2 font-semibold"
	}, "Active Projects"), el("p", {}, "8 projects are currently in progress across your workspace.")))), TabsContent({
		value: "tasks"
	}, Card(CardContent(el("h3", {
		class: "text-foreground mb-2 font-semibold"
	}, "Pending Tasks"), el("p", {}, "24 tasks need your attention this week.")))), TabsContent({
		value: "team"
	}, Card(CardContent(el("h3", {
		class: "text-foreground mb-2 font-semibold"
	}, "Team Members"), el("p", {}, "Manage your team and their access permissions.")))), TabsContent({
		value: "reports"
	}, Card(CardContent(el("h3", {
		class: "text-foreground mb-2 font-semibold"
	}, "Reports"), el("p", {}, "View generated reports and export data."))))));
}
