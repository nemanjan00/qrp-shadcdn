// Ported from ReUI's c-emoji-picker-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Item, ItemContent, ItemMedia, ItemTitle, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, uid } from "@nemanjan00/qrp-shadcdn";
import { DEFAULT_EMOJI_PICKER_I18N, EmojiPicker, EmojiPickerCategories, EmojiPickerContent, EmojiPickerFooter, EmojiPickerHeader, EmojiPickerList, EmojiPickerPreview, EmojiPickerSearch, EmojiPickerSkinTone, EmojiPickerTrigger, EmojiPickerValue, findEmoji, getEmojiValue, withEmojiPicker } from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
import { SmilePlus } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const INITIAL_REACTIONS = [{
	emoji: "🎉",
	label: "party popper",
	people: ["Amara Okafor", "Priya Shah"],
	mine: true
}, {
	emoji: "🚀",
	label: "rocket",
	people: ["Daniel Kim", "Michael Rodriguez", "Priya Shah"],
	mine: false
}, {
	emoji: "👍🏽",
	label: "thumbs up, medium skin tone",
	people: ["Michael Rodriguez", "Amara Okafor"],
	mine: false
}, {
	emoji: "👀",
	label: "eyes",
	people: ["Daniel Kim"],
	mine: false
}];

/* Untoned on purpose: the row draws them in the tone picked in the footer,
   so a toned 👍 joins the matching pill instead of starting a new one. */
const QUICK_REACTIONS = ["👍", "❤️", "😂", "🎉", "🙏", "👀"];
const TONES = DEFAULT_EMOJI_PICKER_I18N.labels.skinTones;

/* The tone goes into the name, or two pills of one emoji would announce
   the same thing. */
const labelOf = (emoji, tone) => tone > 0 && emoji.skins ? `${emoji.label}, ${TONES[tone].toLowerCase()} skin tone` : emoji.label;
const countOf = reaction => reaction.people.length + (reaction.mine ? 1 : 0);

/* "Amara Okafor, Priya Shah and you": you always come last. */
function namesOf(reaction) {
	const names = reaction.mine ? [...reaction.people, "you"] : reaction.people;
	if (names.length === 1) return reaction.mine ? "You" : names[0];
	return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/* A composed first row in the popover, so the common reactions take one
   click. It goes through the picker's own `select`, so the skin tone, the
   recent list and closing on pick behave exactly like a grid pick. Columns
   one cell wide from the grid's gutter put each glyph over a grid column. */
/* A composed first row in the popover, so the common reactions take one
   click. It goes through the picker's own `select`, so the skin tone, the
   recent list and closing on pick behave exactly like a grid pick. */
const QuickReactions = ({
	reactions
}) => withEmojiPicker(picker => el("div", {
	role: "group",
	"aria-label": "Quick reactions",
	class: "grid auto-cols-(--emoji-picker-cell) grid-flow-col justify-start justify-items-center px-(--emoji-picker-gutter) pt-(--emoji-picker-padding)"
}, QUICK_REACTIONS.map(glyph => {
	/* Undefined until the data arrives, which the trigger starts
	   fetching on hover, so the row is rarely disabled for long. */
	const emoji = () => findEmoji(picker.emojis, glyph);
	const value = () => emoji() ? getEmojiValue(emoji(), picker.skinTone) : glyph;
	const mine = () => reactions().some(reaction => reaction.mine && reaction.emoji === value());
	/* Pressed reads as a quiet fill, not a solid primary tile. */
	return Button({
		variant: () => mine() ? "secondary" : "ghost",
		size: "icon-sm",
		"aria-pressed": () => String(mine()),
		"aria-label": () => emoji() ? labelOf(emoji(), picker.skinTone) : glyph,
		disabled: () => !emoji(),
		onclick: () => emoji() && picker.select(emoji())
	}, el("span", {
		"aria-hidden": "true",
		class: "text-(length:--emoji-picker-emoji) leading-none"
	}, EmojiPickerValue({
		value: value
	})));
})));
export default function Pattern() {
	const id = uid("reaction");
	const s = state({
		reactions: INITIAL_REACTIONS,
		announcement: ""
	});

	/* One path for a pill, a quick reaction and a grid pick: reacting with
	   an emoji you already used takes yours back, and a pill nobody is left
	   on goes away. */
	const toggle = (emoji, label) => {
		const existing = s.reactions.find(reaction => reaction.emoji === emoji);
		const mine = !existing?.mine;
		const next = existing ? s.reactions.map(reaction => reaction.emoji === emoji ? {
			...reaction,
			mine
		} : reaction) : [...s.reactions, {
			emoji,
			label,
			people: [],
			mine
		}];
		const kept = next.filter(reaction => countOf(reaction) > 0);
		s.reactions = kept;
		s.announcement = mine ? `You reacted with ${label}` : `Removed your ${label} reaction`;
		/* The pressed pill unmounts with its last reaction, and focus would
		   fall to the page; the add button sits beside the row. */
		if (kept.length < next.length) trigger.focus();
	};
	const trigger = EmojiPickerTrigger({
		variant: "secondary",
		size: "icon-sm",
		title: "Add reaction"
	}, lucideIcon("smile-plus", SmilePlus, {
		"aria-hidden": "true"
	}));
	/* Keyed by the emoji, so a pill keeps its node while its count changes. */
	const pill = key => {
		const reaction = () => s.reactions.find(item => item.emoji === key);
		const count = () => countOf(reaction());
		const descriptionId = `${id}-${key}`;
		/* Base UI's TooltipTrigger renders the Button as its own part. */
		const button = Button({
			"data-slot": "tooltip-trigger",
			id: uid("reaction-pill"),
			variant: () => reaction().mine ? "default" : "secondary",
			size: "sm",
			"aria-pressed": () => String(reaction().mine),
			"aria-label": () => `${reaction().label}, ${count()} ${count() === 1 ? "reaction" : "reactions"}`,
			"aria-describedby": descriptionId,
			onclick: () => toggle(key, reaction().label)
		}, el("span", {
			"aria-hidden": "true",
			class: "text-sm leading-none"
		}, key), el("span", {
			"aria-hidden": "true",
			class: "tabular-nums"
		}, count), el("span", {
			id: descriptionId,
			hidden: true
		}, () => namesOf(reaction()), " reacted with ", () => reaction().label));
		/* The row is the trigger itself: a list() row that renders the
		   Tooltip root's fragment fails in qrp (TODO(qrp): fragment rows). */
		Tooltip(TooltipTrigger(button), TooltipContent(() => namesOf(reaction())));
		/* Base UI keeps tooltip text from screen readers, so the trigger stays
		   described by the names span, not by the tooltip qrp points it at. */
		button.setAttribute("aria-describedby", descriptionId);
		return button;
	};
	return Item({
		variant: "outline",
		class: "max-w-md"
	}, ItemMedia({
		class: "self-start"
	}, Avatar(AvatarImage({
		src: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?w=96&h=96&dpr=2&q=80",
		alt: ""
	}), AvatarFallback("LM"))), ItemContent(ItemTitle("Lucas Martin", el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), el("span", {
		class: "text-muted-foreground font-normal"
	}, "10:42 AM")), el("p", {
		class: "text-pretty"
	}, "Dark mode is live for 10% of workspaces. If error rates hold, everyone gets it on Thursday."), TooltipProvider(el("div", {
		class: "flex flex-wrap items-center gap-1.5 pt-2"
	}, list(() => s.reactions.map(reaction => reaction.emoji), key => key, pill), EmojiPicker({
		// Insert mode: a thunk holds no value, so picks never stick.
		value: () => null,
		"aria-label": "Add reaction",
		onEmojiSelect: ({
			value,
			emoji,
			skinTone
		}) => toggle(value, labelOf(emoji, skinTone))
	}, trigger, EmojiPickerContent({
		side: "bottom",
		align: "end",
		sideOffset: 20
	}, QuickReactions({
		reactions: () => s.reactions
	}), EmojiPickerHeader(EmojiPickerSearch()), EmojiPickerCategories(), EmojiPickerList(), EmojiPickerFooter(EmojiPickerPreview(), EmojiPickerSkinTone()))))), el("p", {
		role: "status",
		class: "sr-only"
	}, () => s.announcement)));
}
