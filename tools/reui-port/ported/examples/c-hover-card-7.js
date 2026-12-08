// Ported from ReUI's c-hover-card-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, onDispose } from "@nemanjan00/qrp";
import { HoverCard, HoverCardContent, HoverCardTrigger, Separator } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { format, formatDistanceToNow } from "date-fns";
export default function Pattern() {
	const s = state({
		now: new Date()
	});
	const timer = setInterval(() => {
		s.now = new Date();
	}, 1000);

	onDispose(() => clearInterval(timer));

	// Static reference time for the "last deployed" example
	const referenceTime = () => new Date(s.now.getTime() - 1000 * 60 * 120); // 2 hours ago

	return el("div", {
		class: "flex min-h-[100px] items-center justify-center"
	}, el("p", {
		class: "text-muted-foreground text-sm"
	}, "Last deployed", " ", HoverCard({
		openDelay: 100,
		closeDelay: 100
	}, HoverCardTrigger({
		class: "text-foreground cursor-default underline decoration-dashed decoration-1 underline-offset-4"
	}, () => formatDistanceToNow(referenceTime(), {
		addSuffix: true
	})), HoverCardContent({
		class: "w-78 p-0"
	}, el("p", {
		class: "text-foreground px-2 py-1 font-medium"
	}, () => formatDistanceToNow(referenceTime(), {
		addSuffix: true
	})), Separator(), el("div", {
		class: "px-2 py-1.5"
	}, el("table", {}, el("tbody", {}, el("tr", {}, el("td", {
		class: "pr-4 pb-1.5"
	}, Badge({
		variant: "outline"
	}, "UTC")), el("td", {
		class: "pr-6 pb-1.5"
	}, () => format(referenceTime(), "MMM d, yyyy")), el("td", {
		class: "text-muted-foreground pb-1.5"
	}, () => format(referenceTime(), "hh:mm:ss a"))), el("tr", {}, el("td", {
		class: "pr-4"
	}, el("span", {
		class: "bg-muted rounded px-1.5 py-0.5 font-medium"
	}, Intl.DateTimeFormat().resolvedOptions().timeZone.split("/").pop()?.replace("_", " ") || "Local")), el("td", {
		class: "pr-6"
	}, () => format(s.now, "MMM d, yyyy")), el("td", {
		class: "text-muted-foreground w-28"
	}, () => format(s.now, "hh:mm:ss a")))))))), " ", "by CI/CD pipeline."));
}
