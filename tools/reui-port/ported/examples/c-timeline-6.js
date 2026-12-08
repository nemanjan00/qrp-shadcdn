// Ported from ReUI's c-timeline-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Collapsible, CollapsibleContent, CollapsibleTrigger, Spinner, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Frame, FrameHeader, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Timeline, TimelineContent, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from "@nemanjan00/qrp-shadcdn/reui/timeline";
import { Check, ChevronRight, Circle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const pipelineSteps = [{
	id: 1,
	title: "Source Code Checkout",
	duration: "12s",
	status: "completed",
	description: "Successfully fetched latest changes from the main branch.",
	user: {
		name: "Alex Johnson",
		avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80"
	}
}, {
	id: 2,
	title: "Dependency Installation",
	duration: "1m 45s",
	status: "completed",
	description: "All npm packages installed and cached for future builds.",
	user: {
		name: "Sarah Chen",
		avatar: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80"
	}
}, {
	id: 3,
	title: "Unit & Integration Tests",
	duration: "Running",
	status: "active",
	description: "Running 142 test suites across the entire codebase...",
	user: {
		name: "Michael Rodriguez",
		avatar: "https://images.unsplash.com/photo-1584308972272-9e4e7685e80f?w=96&h=96&dpr=2&q=80"
	}
}, {
	id: 4,
	title: "Production Build",
	duration: "Pending",
	status: "pending",
	description: "Optimizing assets and generating static site pages.",
	user: {
		name: "Emma Wilson",
		avatar: "https://images.unsplash.com/photo-1485893086445-ed75865251e0?w=96&h=96&dpr=2&q=80"
	}
}];
function StatusIcon({
	status
}) {
	if (status === "completed") return lucideIcon("check", Check, {
		class: "size-3.5"
	});
	if (status === "active") return Spinner({
		class: "size-3.5"
	});
	return lucideIcon("circle", Circle, {
		class: "size-3.5"
	});
}
function StatusBadge({
	status,
	duration
}) {
	const variant = status === "completed" ? "success-light" : status === "active" ? "info-light" : "warning-light";
	return Badge({
		variant: variant,
		size: "sm"
	}, duration);
}
export default function Pattern() {
	return el("div", {
		class: "w-full max-w-lg"
	}, Timeline({
		defaultValue: 3
	}, pipelineSteps.map(step => TimelineItem({
		step: step.id,
		class: "ms-10 pb-10"
	}, TimelineHeader(TimelineSeparator({
		class: "group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.5rem-0.25rem)] group-data-[orientation=vertical]/timeline:translate-y-7"
	}), el("div", {
		class: "flex items-center gap-2"
	}, TimelineTitle({
		class: "text-sm font-semibold"
	}, step.title), StatusBadge({
		status: step.status,
		duration: step.duration
	})), TimelineIndicator({
		class: cn("bg-muted text-muted-foreground group-data-completed/timeline-item:bg-primary group-data-completed/timeline-item:text-primary-foreground flex size-6 items-center justify-center border-none group-data-[orientation=vertical]/timeline:-left-7", step.status === "active" && "ring-primary/20 ring-2")
	}, StatusIcon({
		status: step.status
	}))), TimelineContent({
		class: "mt-2"
	}, Frame({
		stacked: true,
		dense: true,
		spacing: "sm"
	}, Collapsible({
		defaultOpen: true,
		class: "group/collapsible"
	}, CollapsibleTrigger(el("button", {
		// Radix's CollapsibleTrigger (no asChild) is a <button> around its children.
		type: "button",
		"data-slot": "collapsible-trigger",
		class: "flex w-full"
	}, FrameHeader({
		class: "flex grow flex-row items-center justify-between gap-2"
	}, el("div", {
		class: "flex items-center gap-2"
	}, Avatar({
		class: "size-5"
	}, AvatarImage({
		src: step.user.avatar,
		alt: step.user.name
	}), AvatarFallback(step.user.name.charAt(0))), el("span", {
		class: "text-muted-foreground text-xs font-medium"
	}, step.user.name)), lucideIcon("chevron-right", ChevronRight, {
		class: "text-muted-foreground size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90"
	})))), CollapsibleContent(FramePanel(el("p", {
		class: "text-muted-foreground text-sm leading-relaxed"
	}, step.description))))))))));
}
