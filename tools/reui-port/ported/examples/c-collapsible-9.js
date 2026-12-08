// Ported from ReUI's c-collapsible-9 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Card, CardContent, Collapsible, CollapsibleContent, CollapsibleTrigger, Item, ItemMedia, ItemTitle } from "@nemanjan00/qrp-shadcdn";
import { Bell as LucideBell, ChartBar as LucideChartBar, ChevronRight as LucideChevronRight, CreditCard as LucideCreditCard, FileText as LucideFileText, LayoutDashboard as LucideLayoutDashboard, MessageSquare as LucideMessageSquare, Settings as LucideSettings, Shield as LucideShield, User as LucideUser } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const navItems = [{
	id: "dashboard",
	name: "Dashboard",
	icon: lucideIcon("layout-dashboard", LucideLayoutDashboard, {}),
	items: [{
		id: "analytics",
		name: "Analytics",
		icon: lucideIcon("chart-bar", LucideChartBar, {}),
		items: [{
			id: "real-time",
			name: "Real-time",
			icon: lucideIcon("file-text", LucideFileText, {
				"aria-hidden": "true"
			})
		}, {
			id: "historical",
			name: "Historical",
			icon: lucideIcon("file-text", LucideFileText, {
				"aria-hidden": "true"
			})
		}]
	}, {
		id: "reports",
		name: "Reports",
		icon: lucideIcon("message-square", LucideMessageSquare, {
			"aria-hidden": "true"
		})
	}]
}, {
	id: "team",
	name: "Team",
	icon: lucideIcon("user", LucideUser, {
		"aria-hidden": "true"
	}),
	items: [{
		id: "members",
		name: "Members",
		icon: lucideIcon("user", LucideUser, {
			"aria-hidden": "true"
		})
	}, {
		id: "permissions",
		name: "Permissions",
		icon: lucideIcon("shield", LucideShield, {
			"aria-hidden": "true"
		})
	}]
}, {
	id: "billing",
	name: "Billing",
	icon: lucideIcon("credit-card", LucideCreditCard, {
		"aria-hidden": "true"
	})
}, {
	id: "settings",
	name: "Settings",
	icon: lucideIcon("settings", LucideSettings, {
		"aria-hidden": "true"
	})
}, {
	id: "notifications",
	name: "Notifications",
	icon: lucideIcon("bell", LucideBell, {
		"aria-hidden": "true"
	})
}];
function NavMenuItem({
	item,
	level = 0,
	selectedId,
	onSelect
}) {
	const isFolder = Boolean(item.items) && item.items.length > 0;
	if (isFolder) {
		return Collapsible(CollapsibleTrigger({
			asChild: true
		}, Item({
			as: "button",
			type: "button",
			size: "xs",
			class: "hover:bg-accent aria-expanded:bg-accent group/item cursor-pointer py-1.25 focus-visible:ring-inset",
			style: {
				paddingLeft: `${level * 12 + 8}px`
			}
		}, ItemMedia({
			variant: "icon"
		}, el("div", {
			class: "text-muted-foreground group-hover/item:text-foreground size-3.5"
		}, item.icon)), ItemTitle({
			class: "text-sm in-aria-expanded:font-semibold"
		}, item.name), lucideIcon("chevron-right", LucideChevronRight, {
			"aria-hidden": "true",
			class: "text-muted-foreground ml-auto size-4 transition-transform in-aria-expanded:rotate-90"
		}))), CollapsibleContent({
			class: "data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down overflow-hidden motion-reduce:animate-none"
		}, el("div", {
			class: "flex flex-col gap-0.5 pt-0.5"
		}, item.items.map(child => NavMenuItem({
			item: child,
			level: level + 1,
			selectedId: selectedId,
			onSelect: onSelect
		})))));
	}
	return Item({
		size: "xs",
		class: "hover:bg-accent data-[active=true]:bg-accent data-[active=true]:text-foreground group/item cursor-pointer py-1.25",
		"data-active": () => String(selectedId() === item.id),
		style: {
			paddingLeft: `${level * 12 + 8}px`
		},
		onclick: () => onSelect(item.id)
	}, ItemMedia({
		variant: "icon"
	}, el("div", {
		class: "text-muted-foreground group-hover/item:text-foreground group-data-[active=true]/item:text-foreground size-3.5"
	}, item.icon)), ItemTitle({
		class: "text-sm"
	}, item.name));
}
export default function Pattern() {
	const s = state({
		selectedId: "real-time"
	});
	return el("div", {
		class: "min-h-64 w-full max-w-56"
	}, Card({
		class: "p-0"
	}, CardContent({
		class: "p-1"
	}, el("div", {
		class: "flex flex-col gap-0.5"
	}, navItems.map(item => NavMenuItem({
		item: item,
		selectedId: () => s.selectedId,
		onSelect: value => {
			s.selectedId = value;
		}
	}))))));
}
