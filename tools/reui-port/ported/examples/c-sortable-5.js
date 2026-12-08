// Ported from ReUI's c-sortable-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, list, state } from "@nemanjan00/qrp";
import { Switch } from "@nemanjan00/qrp-shadcdn";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Sortable, SortableItem, SortableItemHandle } from "@nemanjan00/qrp-shadcdn/reui/sortable";
import { GripVertical } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const defaultChannels = [{
	id: "1",
	name: "Email",
	description: "Send notifications via email",
	enabled: true
}, {
	id: "2",
	name: "Push Notifications",
	description: "Browser and mobile push",
	enabled: true
}, {
	id: "3",
	name: "SMS",
	description: "Text message alerts",
	enabled: false
}, {
	id: "4",
	name: "Slack",
	description: "Post to Slack channels",
	enabled: true
}, {
	id: "5",
	name: "Webhook",
	description: "Send to custom endpoint",
	enabled: false
}];
export default function Pattern() {
	const s = state({
		channels: defaultChannels
	});
	const toggleChannel = id => {
		s.channels = (prev => prev.map(ch => ch.id === id ? {
			...ch,
			enabled: !ch.enabled
		} : ch))(s.channels);
	};
	return el("div", {
		class: "mx-auto w-full max-w-md"
	}, Frame({
		spacing: "sm"
	}, FrameHeader(FrameTitle("Notification Priority"), FrameDescription("Drag to reorder by priority. Top channels are tried first.")), Sortable({
		value: () => s.channels,
		onValueChange: value => {
			s.channels = value;
		},
		getItemValue: item => item.id,
		strategy: "vertical",
		class: "space-y-1"
	}, list(() => s.channels, channel => channel.id, channel => SortableItem({
		value: channel.id
	}, FramePanel({
		class: "p-0!"
	}, el("div", {
		class: "flex items-center gap-3 px-3 py-2.5"
	}, SortableItemHandle({
		class: "text-muted-foreground hover:text-foreground"
	}, lucideIcon("grip-vertical", GripVertical, {
		class: "size-4"
	})), el("div", {
		class: "min-w-0 flex-1"
	}, el("p", {
		class: "text-sm font-medium"
	}, channel.name), el("p", {
		class: "text-muted-foreground text-xs"
	}, channel.description)), Switch({
		checked: () => channel.enabled,
		onCheckedChange: () => toggleChannel(channel.id)
	}))))))));
}
