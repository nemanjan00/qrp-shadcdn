// Ported from ReUI's c-emoji-picker-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Item, ItemContent, ItemMedia, ItemTitle, Textarea } from "@nemanjan00/qrp-shadcdn";
import { EmojiPicker, EmojiPickerContent, EmojiPickerTrigger } from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
import { CircleCheck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
/* The tabs a kudos note needs. Nature, food, travel and flags leave the
   browse view only: search still reaches every emoji the filter keeps.
   Recent shares its stored list with every picker in the app but resolves
   through the same filter, so a blocked emoji picked elsewhere never
   resurfaces here. */
const CATEGORIES = ["recent", "smileys", "people", "activities", "objects", "symbols"];

/* Hexcodes kept out of a workplace recognition tool. */
const BLOCKED = new Set(["1F346", "1F351", "1F4A9", "1F595", "1F52B", "1F92C"]);

/* Module scope, so the filter keeps one identity across renders. */
const workplaceSafe = emoji => !BLOCKED.has(emoji.id);

/* A space goes after a word or a sentence mark, never after a space, an
   opening bracket or another emoji, so two picks in a row sit flush. */
const SPACE_AFTER = /[^\s\p{Ps}\p{Pi}\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u{FE0F}\u{20E3}\u{E007F}]$/u;

/* And before a word, never before the comma or stop that follows it. */
const SPACE_BEFORE = /^[\p{L}\p{N}]/u;
export default function Pattern() {
	const s = state({
		note: "",
		sent: false
	});
	// Element holders, filled as the composer and the confirmation mount.
	const noteRef = { current: null };
	const confirmationRef = { current: null };

	/* A blurred textarea keeps its selection, so the pick lands at the caret,
     spaced off the words beside it, and the caret stays right after it. */
	const insert = emoji => {
		const field = noteRef.current;
		if (!field) return;
		const {
			value,
			selectionStart,
			selectionEnd
		} = field;
		const before = value.slice(0, selectionStart);
		const after = value.slice(selectionEnd);
		const lead = SPACE_AFTER.test(before) ? " " : "";
		const trail = SPACE_BEFORE.test(after) ? " " : "";
		const caret = before.length + lead.length + emoji.length;
		field.value = before + lead + emoji + trail + after;
		field.setSelectionRange(caret, caret);
		s.note = field.value;
	};

	/* Send unmounts with the composer, so focus moves to the confirmation
     instead of falling back to the page body. The frame waits for the
     commit that mounts it. */
	const send = () => {
		s.sent = true;
		requestAnimationFrame(() => confirmationRef.current?.focus());
	};

	/* Undo brings the draft back untouched, caret at the end. */
	const undo = () => {
		s.sent = false;
		requestAnimationFrame(() => {
			const field = noteRef.current;
			field?.focus();
			field?.setSelectionRange(field.value.length, field.value.length);
		});
	};
	// text-sm: ReUI's (base-vega) Card sets the body size the content is
	// laid out in; the stock new-york Card leaves it at the page's base.
	return Card({
		class: "w-full max-w-sm text-sm"
	}, CardHeader(el("div", {
		class: "row-span-2 flex items-center gap-3"
	}, Avatar({
		size: "lg"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80",
		alt: ""
	}), AvatarFallback("DK")), el("div", {
		class: "flex min-w-0 flex-col gap-0.5"
	}, CardTitle("Kudos for Daniel Kim"), CardDescription("Staff engineer, Platform")))), CardContent(when(() => s.sent, () =>
	/* The kudos renders as the feed entry it became. A plain paragraph,
     not ItemDescription, which clamps to two lines: this is where the
     sender reads back the whole note. */
		Item({
			variant: "muted"
		}, ItemMedia({
			class: "self-start"
		}, Avatar(AvatarImage({
			src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
			alt: ""
		}), AvatarFallback("MS"))), ItemContent(ItemTitle("Mira Stone", el("span", {
			"aria-hidden": "true",
			class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
		}), el("span", {
			class: "text-muted-foreground font-normal"
		}, "Just now")), el("p", {
			class: "wrap-break-word whitespace-pre-wrap"
		}, () => s.note.trim()))), () => {
		noteRef.current = Textarea({
			value: () => s.note,
			oninput: event => {
				s.note = event.target.value;
			},
			placeholder: "Write a note for Daniel",
			"aria-label": "Kudos for Daniel Kim"
		});
		return noteRef.current;
	})), CardFooter(when(() => s.sent, () => {
	/* Undo sits at the start, away from where Send was, so a double
     click cannot send and take it back. No gap: the link's own
     padding spaces it, so it reads as part of the sentence. */
		confirmationRef.current = el("p", {
			tabindex: -1,
			class: "text-muted-foreground flex items-center gap-2 outline-none"
		}, lucideIcon("circle-check", CircleCheck, {
			"aria-hidden": "true",
			class: "size-4"
		}), "Posted in #platform");
		return el("div", {
			class: "flex items-center"
		}, confirmationRef.current, Button({
			variant: "link",
			onclick: undo
		}, "Undo"));
	}, () => el("div", {
		class: "flex w-full items-center justify-between gap-2"
	}, el("p", {
		class: "text-muted-foreground"
	}, "Posts to #platform"), el("div", {
		class: "flex items-center gap-2"
	}, EmojiPicker({
		// Insert mode: a thunk holds no value, so picks never stick.
		value: () => null,
		"aria-label": "Add emoji",
		categories: CATEGORIES,
		emojiVersion: 14,
		filter: workplaceSafe,
		onEmojiSelect: ({
			value
		}) => insert(value)
	}, EmojiPickerTrigger({
		variant: "ghost",
		size: "icon"
	}), EmojiPickerContent({
		side: "bottom",
		align: "end",
		returnFocus: noteRef
	})), Button({
		disabled: () => !s.note.trim(),
		onclick: send
	}, "Send kudos"))))), el("p", {
		role: "status",
		class: "sr-only"
	}, () => s.sent ? "Kudos for Daniel Kim posted in #platform" : ""));
}
