// Ported from ReUI's c-sortable-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { BarChart3, Calendar, Folder, GripVertical, Inbox, LayoutDashboard, Settings } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultItems = [{
	id: "1",
	label: "Dashboard",
	icon: lucideIcon("layout-dashboard", LayoutDashboard, {
		class: "text-muted-foreground size-4"
	})
}, {
	id: "2",
	label: "Inbox",
	icon: lucideIcon("inbox", Inbox, {
		class: "text-muted-foreground size-4"
	}),
	count: 5
}, {
	id: "3",
	label: "Projects",
	icon: lucideIcon("folder", Folder, {
		class: "text-muted-foreground size-4"
	}),
	count: 12
}, {
	id: "4",
	label: "Calendar",
	icon: lucideIcon("calendar", Calendar, {
		class: "text-muted-foreground size-4"
	})
}, {
	id: "5",
	label: "Analytics",
	icon: lucideIcon("bar-chart-3", BarChart3, {
		class: "text-muted-foreground size-4"
	})
}, {
	id: "6",
	label: "Settings",
	icon: lucideIcon("settings", Settings, {
		class: "text-muted-foreground size-4"
	})
}];
export default function Pattern() {
	const s = state({
		items: defaultItems
	});
	return el("div", {
		class: "mx-auto w-full max-w-xs"
	}, Frame({
		spacing: "xs"
	}, FrameHeader(FrameTitle("Navigation")), FramePanel({
		class: "p-2!"
	}, Sortable({
		value: () => s.items,
		onValueChange: value => {
			s.items = value;
		},
		getItemValue: item => item.id,
		strategy: "vertical",
		class: "space-y-0.5"
	}, list(() => s.items, item => item.id, item => SortableItem({
		value: item.id
	}, el("div", {
		class: "hover:bg-accent flex items-center gap-1.5 rounded-md px-2 py-1.5 transition-colors"
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground opacity-0 transition-opacity group-hover:opacity-100 [div:hover>&]:opacity-100"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "size-3.5"
	})), item.icon, el("span", {
		class: "flex-1 text-sm"
	}, item.label), item.count && Badge({
		variant: "outline",
		size: "sm",
		class: "rounded-full"
	}, item.count))))))));
}
