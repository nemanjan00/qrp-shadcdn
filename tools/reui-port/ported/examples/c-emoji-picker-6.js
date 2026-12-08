// Ported from ReUI's c-emoji-picker-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, when } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, InputGroup, InputGroupAddon, InputGroupInput, Item, ItemContent, ItemDescription, ItemMedia, ItemTitle, uid } from "@nemanjan00/qrp-shadcdn";
import { EmojiPicker, EmojiPickerContent, EmojiPickerTrigger, getEmojiValue, searchEmojis, useEmojiPickerData } from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
import { Send } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const photo = id => `https://images.unsplash.com/photo-${id}?w=96&h=96&dpr=2&q=80`;
const PRIYA = {
	name: "Priya Shah",
	initials: "PS",
	avatar: photo("1584308972272-9e4e7685e80f")
};
const LUCAS = {
	name: "Lucas Martin",
	initials: "LM",
	avatar: photo("1527980965255-d3b416303d12")
};
const ME = {
	name: "Mira Stone",
	initials: "MS",
	avatar: photo("1494790108377-be9c29b29330")
};
const THREAD = [{
	id: "c1",
	author: PRIYA,
	time: "10:12 AM",
	text: "Moved the promo code field under the total and tightened the order summary. Ready for another look."
}, {
	id: "c2",
	author: LUCAS,
	time: "10:20 AM",
	text: "Pay button stays above the fold on the smallest phones now."
}];

/* Ends mid-shortcode so the suggestions already show on load. */
const DRAFT = "So much cleaner now :fire";

/* `:` then two or more letters, right before the caret. */
const TOKEN = /(?:^|\s):([\p{L}\p{N}_+-]{2,})$/u;
/* The rest of the word after the caret, replaced along with the token. */
const TAIL = /^[\p{L}\p{N}_+-]*/u;
/* A finished `:shortcode:`, converted as soon as the closing colon lands. */
const FINISHED = /:([a-z0-9_+-]+):$/;
const shortcodeOf = emoji => `:${emoji.shortcodes[0] ?? emoji.label.replace(/\s+/g, "_")}:`;
const sentenceCase = text => text.charAt(0).toUpperCase() + text.slice(1);
export default function Pattern() {
	const id = uid("comment");
	/* The same shared data the picker loads, fetched once for both. */
	const emojiData = useEmojiPickerData();
	const s = state({
		comments: THREAD,
		text: DRAFT,
		caret: DRAFT.length,
		highlight: 0,
		/* Escape hides the list for this exact token only; the next keystroke
		   makes a new token and the list comes back. */
		dismissed: null
	});
	const fieldRef = { current: null };
	const empty = () => !s.text.trim();
	const token = () => TOKEN.exec(s.text.slice(0, s.caret))?.[1] ?? null;

	/* One search per token, however many bindings read the suggestions. */
	let searched = { key: null, list: [] };
	const suggestions = () => {
		const current = token();
		const data = emojiData.data;
		const key = current && data && current !== s.dismissed ? current : null;
		if (key !== searched.key || (key && searched.data !== data)) {
			searched = { key, data, list: key ? searchEmojis(data.emojis, key, { limit: 5 }) : [] };
		}
		return searched.list;
	};
	const active = () => {
		const shown = suggestions();
		return shown[Math.min(s.highlight, shown.length - 1)];
	};
	const open = () => suggestions().length > 0;
	const place = (next, position) => {
		s.text = next;
		s.caret = position;
		s.highlight = 0;
		/* Focus now, the caret after the value is written, or the browser
		   parks it at the end of the text. */
		fieldRef.current?.focus();
		requestAnimationFrame(() => fieldRef.current?.setSelectionRange(position, position));
	};
	const accept = emoji => {
		const current = token();
		if (!current) return;
		const from = s.caret - current.length - 1;
		const to = s.caret + (TAIL.exec(s.text.slice(s.caret))?.[0].length ?? 0);
		const rest = s.text.slice(to);
		const value = getEmojiValue(emoji);
		/* Reuse a space that already follows the word instead of doubling it;
		   either way the caret lands after the space, ready for the next word. */
		const insert = /^\s/.test(rest) ? value : `${value} `;
		place(s.text.slice(0, from) + insert + rest, from + value.length + 1);
	};

	/* A pick from the picker lands at the caret. The field is blurred while
	   the popover is open, so this writes the value and the selection by
	   hand; returnFocus brings focus back with the caret already placed. */
	const insert = value => {
		const field = fieldRef.current;
		if (!field) return;
		const start = field.selectionStart ?? s.text.length;
		const end = field.selectionEnd ?? start;
		const next = s.text.slice(0, start) + value + s.text.slice(end);
		field.value = next;
		field.setSelectionRange(start + value.length, start + value.length);
		s.text = next;
		s.caret = start + value.length;
	};
	const post = event => {
		event?.preventDefault();
		/* An empty submit sends the user back to the field. */
		if (empty()) {
			fieldRef.current?.focus();
			return;
		}
		s.comments = [...s.comments, {
			id: `c${s.comments.length + 1}`,
			author: ME,
			time: "Just now",
			text: s.text.trim()
		}];
		s.dismissed = null;
		place("", 0);
	};
	/* React's onSelect: the caret after any selection change in the field. */
	const trackCaret = event => {
		s.caret = event.currentTarget.selectionEnd ?? 0;
	};
	fieldRef.current = InputGroupInput({
		value: () => s.text,
		role: "combobox",
		"aria-expanded": () => String(open()),
		"aria-controls": () => open() ? `${id}-list` : null,
		"aria-activedescendant": () => active() ? `${id}-${active().id}` : null,
		"aria-autocomplete": "list",
		"aria-label": "Add a comment",
		placeholder: "Add a comment",
		oninput: event => {
			const value = event.target.value;
			const position = event.target.selectionStart ?? value.length;
			s.text = value;
			s.caret = position;
			s.highlight = 0;
			s.dismissed = null;
			const finished = FINISHED.exec(value.slice(0, position));
			const match = finished && emojiData.data?.emojis.find(emoji => emoji.shortcodes.includes(finished[1]));
			if (finished && match) {
				const head = value.slice(0, position - finished[0].length) + getEmojiValue(match);
				place(head + value.slice(position), head.length);
			}
		},
		onselect: trackCaret,
		onkeyup: trackCaret,
		onmouseup: trackCaret,
		/* A list left open after focus moves on reads as stuck. Coming back
		   to an unfinished token shows it again. */
		onblur: () => {
			s.dismissed = token();
		},
		onfocus: () => {
			s.dismissed = null;
		},
		onkeydown: event => {
			/* Enter also confirms an IME composition; that one belongs
			   to the input method. */
			if (event.isComposing) return;
			/* Cmd/Ctrl+Enter posts the draft as typed, list or not. */
			if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
				event.preventDefault();
				post();
				return;
			}
			/* With no list open, Enter submits and Tab leaves. */
			const current = active();
			if (!current) return;
			const shown = suggestions();
			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				event.preventDefault();
				const step = event.key === "ArrowDown" ? 1 : -1;
				s.highlight = (shown.indexOf(current) + step + shown.length) % shown.length;
			} else if (event.key === "Enter" || event.key === "Tab" && !event.shiftKey) {
				event.preventDefault();
				accept(current);
			} else if (event.key === "Escape") {
				event.preventDefault();
				s.dismissed = token();
			}
		}
	});

	/* The DOM caret starts at 0 while `caret` starts at the end; matching them
	   makes a click into the field resume where the draft stops. */
	requestAnimationFrame(() => fieldRef.current?.setSelectionRange(DRAFT.length, DRAFT.length));

	// text-sm: ReUI's (base-vega) Card sets the body size the thread is
	// laid out in; the stock new-york Card leaves it at the page's base.
	return Card({
		class: "w-full max-w-md text-sm"
	}, CardHeader(CardTitle("Mobile checkout"), CardDescription("Design review")), CardContent(el("div", {
		role: "log",
		"aria-label": "Comments",
		class: "flex flex-col gap-4"
	}, list(() => s.comments, comment => comment.id, comment => el("div", {
		class: "flex gap-3"
	}, Avatar(AvatarImage({
		src: comment.author.avatar,
		alt: ""
	}), AvatarFallback(comment.author.initials)), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-1"
	}, el("div", {
		class: "flex items-center gap-2 font-medium"
	}, comment.author.name, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), el("span", {
		class: "text-muted-foreground font-normal"
	}, comment.time)), el("p", {
		class: "text-pretty wrap-break-word"
	}, comment.text)))))), CardFooter(el("form", {
		onsubmit: post,
		class: "flex w-full flex-col gap-2"
	}, el("p", {
		role: "status",
		class: "sr-only"
	}, () => open() ? `${suggestions().length} emoji suggestion${suggestions().length === 1 ? "" : "s"}` : ""), InputGroup(fieldRef.current, InputGroupAddon({
		align: "inline-end"
	}, EmojiPicker({
		// Insert mode: a thunk holds no value, so picks never stick.
		value: () => null,
		"aria-label": "Add emoji",
		/* Opening it hides the suggestions, which would sit under the popover. */
		onOpenChange: next => {
			if (next) {
				s.dismissed = token();
			}
		},
		onEmojiSelect: ({
			value
		}) => insert(value)
	}, EmojiPickerTrigger({
		variant: "ghost",
		size: "icon-sm"
	}), EmojiPickerContent({
		side: "top",
		align: "end",
		returnFocus: fieldRef
	})), Button({
		type: "submit",
		variant: () => empty() ? "ghost" : "default",
		size: "icon-sm",
		"aria-label": "Post comment",
		"aria-disabled": () => String(empty())
	}, lucideIcon("send", Send, {
		"aria-hidden": "true"
	})))), when(open, () => el("div", {
		id: `${id}-list`,
		role: "listbox",
		"aria-label": "Emoji suggestions",
		class: "flex flex-col",
		/* Rows are not focusable: a press would blur the field, closing the
		   list before the click lands. */
		onpointerdown: event => event.preventDefault()
	}, list(() => suggestions().map(emoji => emoji.id), key => key, key => {
		const emoji = () => suggestions().find(item => item.id === key);
		const selected = () => active()?.id === key;
		return Item({
			id: `${id}-${key}`,
			role: "option",
			size: "xs",
			variant: () => selected() ? "outline" : "default",
			"aria-selected": () => String(selected()),
			onpointermove: () => {
				s.highlight = suggestions().findIndex(item => item.id === key);
			},
			onclick: () => accept(emoji())
		}, ItemMedia({
			"aria-hidden": "true"
		}, el("span", {
			class: "text-xl leading-none"
		}, emoji().emoji)), ItemContent({
			class: "min-w-0"
		}, el("div", {
			class: "flex min-w-0 items-baseline justify-between gap-2"
		}, ItemTitle(el("span", {
			class: "truncate"
		}, sentenceCase(emoji().label))), ItemDescription({
			class: "shrink-3"
		}, el("span", {
			class: "block truncate"
		}, shortcodeOf(emoji()))))));
	}))))));
}
