// Ported from ReUI's c-card-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardContent, CardFooter, CardHeader, CardTitle, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { ExternalLink as LucideExternalLink, MoreHorizontal as LucideMoreHorizontal, Settings as LucideSettings, User as LucideUser } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs gap-2 pt-5"
	}, CardHeader({
		class: "flex items-center justify-between"
	}, CardTitle("Need a help in Claim?"), DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "icon"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "end",
		class: "w-48"
	}, DropdownMenuGroup(DropdownMenuLabel("Team Settings"), DropdownMenuSeparator(), DropdownMenuItem(lucideIcon("user", LucideUser, {
		"aria-hidden": "true"
	}), el("span", {}, "Manage members")), DropdownMenuItem(lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	}), el("span", {}, "Team preferences"))), DropdownMenuSeparator(), DropdownMenuItem(lucideIcon("external-link", LucideExternalLink, {
		"aria-hidden": "true"
	}), el("span", {}, "Open dashboard"))))), CardContent({
		class: "mb-2"
	}, el("p", {}, "Go to this step by step guideline process on how to certify for your weekly benefits:")), CardFooter(Button({
		size: "sm"
	}, Avatar({
		class: "size-5"
	}, AvatarImage({
		src: "https://github.com/shadcn.png",
		alt: "@shadcn"
	}), AvatarFallback("CH")), el("span", {
		class: "text-xs"
	}, "@shadcn"))));
}
