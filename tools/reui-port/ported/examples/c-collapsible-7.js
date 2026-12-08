// Ported from ReUI's c-collapsible-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, onDispose } from "@nemanjan00/qrp";
import { Button, Collapsible, CollapsibleContent, CollapsibleTrigger, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Check as LucideCheck, ChevronRight as LucideChevronRight, Copy as LucideCopy, Lock as LucideLock, MoreHorizontal as LucideMoreHorizontal, Plus as LucidePlus, Trash as LucideTrash } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const COPIED_FOR = 2000;
const initialKeys = [{
	id: "1",
	name: "Production",
	key: "AUDO230454*242SDIFPPL"
}, {
	id: "2",
	name: "Development",
	key: "DUILO30454*242SDIFUIP"
}, {
	id: "3",
	name: "Staging",
	key: "IPPODAS230454*242SDI"
}];
export default function Pattern() {
	const s = state({
		keys: initialKeys
	});
	return el("div", {
		class: "h-54 w-full max-w-xs"
	}, Frame({
		stacked: true,
		dense: true,
		spacing: "sm"
	}, Collapsible({
		defaultOpen: true
	}, CollapsibleTrigger({
		as: "button",
		class: "flex w-full"
	}, FrameHeader({
		class: "flex grow flex-row items-center justify-between gap-1.5 py-1!"
	}, lucideIcon("chevron-right", LucideChevronRight, {
		"aria-hidden": "true",
		class: "text-muted-foreground size-4 transition-transform in-aria-expanded:rotate-90"
	}), FrameTitle({
		class: "text-sm font-medium"
	}, "API Keys"), Button({
		variant: "ghost",
		size: "icon-sm",
		class: "hover:border-border ml-auto"
	}, lucideIcon("plus", LucidePlus, {
		"aria-hidden": "true"
	})))), CollapsibleContent(FramePanel(el("div", {
		class: "flex flex-col gap-2.5"
	}, list(() => s.keys, item => item.id, item => ApiKeyItem({
		item,
		onDelete: id => {
			s.keys = s.keys.filter(key => key.id !== id);
		}
	}))))))));
}
function ApiKeyItem({
	item,
	onDelete
}) {
	const copy = state({ copied: false });
	const timers = new Set();
	onDispose(() => timers.forEach(clearTimeout));
	const copyToClipboard = value => {
		if (!navigator.clipboard || !value) {
			return;
		}
		navigator.clipboard.writeText(value).then(() => {
			copy.copied = true;
			const timer = setTimeout(() => {
				timers.delete(timer);
				copy.copied = false;
			}, COPIED_FOR);
			timers.add(timer);
		}, console.error);
	};
	return el("div", {
		class: "flex items-center justify-between gap-3.5"
	}, el("div", {
		class: "flex items-center gap-3"
	}, el("div", {
		class: "flex items-center gap-1.5"
	}, el("div", {
		class: "bg-muted border-border/60 flex size-5.5 shrink-0 items-center justify-center rounded-sm border-2"
	}, lucideIcon("lock", LucideLock, {
		"aria-hidden": "true",
		class: "size-3.25 text-emerald-600"
	})), el("div", {
		class: "w-10 truncate text-xs"
	}, item.name)), el("div", {
		class: "bg-muted w-40 truncate rounded-md px-2 py-1 text-xs"
	}, item.key)), el("div", {
		class: "flex shrink-0 items-center"
	}, DropdownMenu(DropdownMenuTrigger({
		asChild: true
	}, Button({
		variant: "ghost",
		size: "icon-xs"
	}, lucideIcon("more-horizontal", LucideMoreHorizontal, {
		"aria-hidden": "true"
	}))), DropdownMenuContent({
		align: "start",
		class: "min-w-32"
	}, DropdownMenuItem({
		onclick: () => copyToClipboard(item.key)
	}, () => copy.copied ? lucideIcon("check", LucideCheck, {
		"aria-hidden": "true",
		class: "text-green-500"
	}) : lucideIcon("copy", LucideCopy, {
		"aria-hidden": "true"
	}), el("span", {}, () => copy.copied ? "Copied" : "Copy key")), DropdownMenuItem({
		variant: "destructive",
		onclick: () => onDelete(item.id)
	}, lucideIcon("trash", LucideTrash, {
		"aria-hidden": "true"
	}), el("span", {}, "Delete"))))));
}
