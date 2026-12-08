// Ported from ReUI's c-table-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
const activities = [{
	user: "Sarah Chen",
	avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
	action: "Deployed",
	target: "production",
	badge: "success",
	timestamp: "2 minutes ago"
}, {
	user: "Marcus Johnson",
	avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
	action: "Merged",
	target: "feat/auth-flow",
	badge: "info",
	timestamp: "15 minutes ago"
}, {
	user: "Emily Park",
	avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=96&h=96&dpr=2&q=80",
	action: "Commented",
	target: "PR #284",
	badge: "outline",
	timestamp: "1 hour ago"
}, {
	user: "David Kim",
	avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=96&h=96&dpr=2&q=80",
	action: "Reverted",
	target: "hotfix/api-crash",
	badge: "destructive",
	timestamp: "3 hours ago"
}, {
	user: "Sofia Davis",
	avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
	action: "Created",
	target: "issue #512",
	badge: "secondary",
	timestamp: "5 hours ago"
}];
export default function Pattern() {
	return el("div", {
		class: "mx-auto flex w-full max-w-2xl flex-col"
	}, Frame({
		spacing: "xs"
	}, FramePanel({
		class: "p-0!"
	}, Table(TableHeader(TableRow(TableHead("User"), TableHead("Action"), TableHead("Target"), TableHead({
		class: "text-right"
	}, "Time"))), TableBody(activities.map((activity) => TableRow(TableCell(el("div", {
		class: "flex items-center gap-3"
	}, Avatar({
		size: "sm"
	}, AvatarImage({
		src: activity.avatar,
		alt: activity.user
	}), AvatarFallback(activity.user.split(" ").map(n => n[0]).join(""))), el("span", {
		class: "text-sm font-medium"
	}, activity.user))), TableCell(Badge({
		variant: activity.badge,
		size: "sm"
	}, activity.action)), TableCell({
		class: "font-mono text-sm"
	}, activity.target), TableCell({
		class: "text-muted-foreground text-right text-sm"
	}, activity.timestamp))))))));
}
