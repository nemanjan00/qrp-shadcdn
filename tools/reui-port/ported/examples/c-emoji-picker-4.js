// Ported from ReUI's c-emoji-picker-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when, onDispose } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Badge, Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator, Button, Card, CardContent, CardHeader, PopoverTitle, Separator, uid } from "@nemanjan00/qrp-shadcdn";
import { EmojiPicker, EmojiPickerCategories, EmojiPickerContent, EmojiPickerFooter, EmojiPickerHeader, EmojiPickerList, EmojiPickerPreview, EmojiPickerSearch, EmojiPickerSkinTone, EmojiPickerTrigger, EmojiPickerValue, withEmojiPicker } from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
import { FileText, SmilePlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const RANDOM_CATEGORIES = new Set(["nature", "food", "travel", "activities", "objects"]);

/* Rendered inside the picker for its loaded emoji and its select(), so
   Random commits and closes the popover exactly like a click on a cell. */
const IconMenuTitle = ({
	titleId
}) => withEmojiPicker(picker => el("div", {
	class: "flex items-center justify-between gap-2 px-(--emoji-picker-padding) pt-(--emoji-picker-padding)"
}, PopoverTitle({
	id: titleId
}, "Icon"), el("div", {
	class: "flex items-center gap-1"
}, Button({
	type: "button",
	variant: "ghost",
	size: "sm",
	disabled: () => picker.emojis.length === 0,
	onclick: () => {
		/* Objects, places, food and nature make page icons. Faces read
		   as a mood, symbols as a status ("Black square button") and
		   flags render as letters on Windows. */
		const pool = picker.emojis.filter(emoji => RANDOM_CATEGORIES.has(emoji.category));
		picker.select(pool[Math.floor(Math.random() * pool.length)]);
	}
}, "Random"), Button({
	type: "button",
	variant: "ghost",
	size: "sm",
	disabled: () => !picker.value,
	onclick: () => {
		/* Closing hands focus back to the trigger, the same button now
		   reading Add icon. */
		picker.clear();
		picker.setOpen(false);
	}
}, "Remove"))));
export default function Pattern() {
	const titleId = uid("icon-title");
	/* Preselected: the page already has a stored icon, kept as the emoji
	   itself so it fits a plain text column. */
	const s = state({
		icon: "🎯"
	});

	/* One trigger across both states, so the popover keeps its anchor and
	   focus its target: the stored icon at 72px, or "Add icon". */
	const trigger = EmojiPickerTrigger({
		variant: "ghost",
		size: () => s.icon ? "icon" : "sm",
		class: () => s.icon ? "size-18" : null,
		"aria-label": () => s.icon ? null : "Add icon"
	}, when(() => Boolean(s.icon), () => el("span", {
		class: "text-6xl"
	}, EmojiPickerValue()), () => [lucideIcon("smile-plus", SmilePlus, {
		"data-icon": "inline-start",
		"aria-hidden": "true"
	}), "Add icon"]));
	const slot = el("div", {
		class: "-ms-1.5 flex h-18 items-end"
	}, trigger);

	/* Every style pads a ghost button differently, so the pull is read off the
	   button: it puts the glyph, not the box, on the title's edge. */
	if (typeof ResizeObserver !== "undefined") {
		const observer = new ResizeObserver(() => {
			const mark = trigger.querySelector("svg, [data-slot=emoji-picker-value]");
			if (!mark) return;
			const box = trigger.getBoundingClientRect();
			const glyph = mark.getBoundingClientRect();
			const inset = getComputedStyle(slot).direction === "rtl" ? box.right - glyph.right : glyph.left - box.left;
			slot.style.marginInlineStart = `${-inset}px`;
		});
		observer.observe(trigger);
		onDispose(() => observer.disconnect());
	}
	return EmojiPicker({
		value: () => s.icon,
		onValueChange: value => {
			s.icon = value;
		},
		"aria-label": "Page icon"
	}, Card({
		class: "w-full max-w-xl"
	}, CardHeader(Breadcrumb(BreadcrumbList(BreadcrumbItem(BreadcrumbLink({
		href: "#"
	}, "Workspace")), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbLink({
		href: "#"
	}, "Projects")), BreadcrumbSeparator(), BreadcrumbItem(BreadcrumbPage(el("span", {
		class: "flex items-center gap-1.5"
	}, el("span", {
		"aria-hidden": "true",
		class: "flex size-4 shrink-0 items-center justify-center text-base"
	}, when(() => Boolean(s.icon), () => EmojiPickerValue(), () => lucideIcon("file-text", FileText, {
		class: "size-4"
	}))), "Q4 planning")))))), Separator(), CardContent(el("div", {
		class: "flex flex-col gap-5"
	}, el("div", {
		class: "flex flex-col gap-3"
	}, slot, el("div", {
		class: "flex flex-col gap-2"
	}, el("h2", {
		class: "text-3xl font-semibold tracking-tight"
	}, "Q4 planning"), el("p", {
		class: "text-muted-foreground"
	}, "Goals, owners and launch dates for the quarter."))), el("div", {
		class: "overflow-x-clip"
	}, el("div", {
		class: "text-muted-foreground -ms-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-2"
	}, el("div", {
		class: "flex items-center gap-2.5"
	}, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), el("div", {
		class: "flex items-center gap-2"
	}, Avatar({
		size: "sm"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=96&h=96&dpr=2&q=80",
		alt: ""
	}), AvatarFallback("AO")), el("span", {
		class: "text-foreground font-medium"
	}, "Amara Okafor"))), el("div", {
		class: "flex items-center gap-2.5"
	}, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), Badge({
		variant: "secondary"
	}, "On track")), el("div", {
		class: "flex items-center gap-2.5"
	}, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), el("span", {}, "Edited 2 days ago"))))))), EmojiPickerContent({
		align: "start",
		"aria-labelledby": titleId
	}, IconMenuTitle({
		titleId: titleId
	}), EmojiPickerHeader(EmojiPickerSearch()), EmojiPickerCategories(), EmojiPickerList(), EmojiPickerFooter(EmojiPickerPreview(), EmojiPickerSkinTone())));
}
