// Ported from ReUI's c-select-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Field, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
import { Activity as LucideActivity, LayoutDashboard as LucideLayoutDashboard, Scan as LucideScan, Settings as LucideSettings, Shield as LucideShield } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const items = [{
	label: "Select an option",
	value: null,
	icon: lucideIcon("scan", LucideScan, {
		class: "text-muted-foreground size-4"
	})
}, {
	label: "Dashboard",
	value: "dashboard",
	icon: lucideIcon("layout-dashboard", LucideLayoutDashboard, {
		class: "text-muted-foreground size-4"
	})
}, {
	label: "Activity",
	value: "activity",
	icon: lucideIcon("activity", LucideActivity, {
		class: "text-muted-foreground size-4"
	})
}, {
	label: "Security",
	value: "security",
	icon: lucideIcon("shield", LucideShield, {
		class: "text-muted-foreground size-4"
	})
}, {
	label: "Settings",
	value: "settings",
	icon: lucideIcon("settings", LucideSettings, {
		class: "text-muted-foreground size-4"
	})
}];
export default function Pattern() {
	return Field({
		class: "max-w-xs"
	}, Select(SelectTrigger({
		class: "w-[200px]"
	}, SelectValue({
		placeholder: "Select an option"
	})), SelectContent({
		position: "popper"
	}, SelectGroup(items.slice(1).map(item => SelectItem({
		value: item.value
	}, item.icon, item.label))))));
}
