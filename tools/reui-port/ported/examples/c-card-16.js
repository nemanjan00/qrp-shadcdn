// Ported from ReUI's c-card-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, Button, Card, CardContent, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Check as LucideCheck, MoreVertical as LucideMoreVertical } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	return Card({
		class: "w-full max-w-sm p-0"
	}, CardContent({
		class: "p-0"
	}, el("div", {
		class: "flex items-center justify-between border-b px-3 py-2"
	}, Badge({
		variant: "secondary"
	}, lucideIcon("check", LucideCheck, {
		"aria-hidden": "true"
	}), "Live"), DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "icon",
		class: "text-muted-foreground",
		"aria-label": "More options"
	}, lucideIcon("more-vertical", LucideMoreVertical, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		class: "w-32",
		align: "end"
	}, DropdownMenuGroup(DropdownMenuItem("Edit"), DropdownMenuItem("Copy link"))))), el("div", {
		class: "space-y-3 p-4"
	}, el("div", {
		class: "flex items-start justify-between gap-2"
	}, el("h3", {
		class: "text-sm leading-tight font-medium"
	}, "Integration name"), Badge({
		variant: "success-light",
		size: "sm"
	}, "Installed")), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Short description of the integration and what it does in one line."), AvatarGroup(Avatar({
		class: "size-6"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
		alt: "User 1"
	}), AvatarFallback("SC")), Avatar({
		class: "size-6"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80",
		alt: "User 2"
	}), AvatarFallback("MR")), Avatar({
		class: "size-6"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80",
		alt: "User 3"
	}), AvatarFallback("EW")), AvatarGroupCount({
		class: "size-6 border text-[10px]"
	}, "+3"))), el("div", {
		class: "border-t p-3"
	}, Button({
		variant: "outline",
		class: "w-full"
	}, "Open"))));
}
