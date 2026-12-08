// Ported from ReUI's c-emoji-picker-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage, Bubble, BubbleContent, BubbleGroup, Button, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, InputGroup, InputGroupAddon, InputGroupInput, Message, MessageAvatar, MessageContent, MessageHeader, Separator } from "@nemanjan00/qrp-shadcdn";
import { EmojiPicker, EmojiPickerContent, EmojiPickerTrigger } from "@nemanjan00/qrp-shadcdn/reui/emoji-picker";
import { Send } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const photo = id => `https://images.unsplash.com/photo-${id}?w=96&h=96&dpr=2&q=80`;
const AMARA = {
	name: "Amara Okafor",
	initials: "AO",
	avatar: photo("1519699047748-de8e457a634e")
};
const LUCAS = {
	name: "Lucas Martin",
	initials: "LM",
	avatar: photo("1527980965255-d3b416303d12")
};
const PRIYA = {
	name: "Priya Shah",
	initials: "PS",
	avatar: photo("1584308972272-9e4e7685e80f")
};
const MIRA = {
	name: "Mira Stone",
	initials: "MS",
	avatar: photo("1494790108377-be9c29b29330")
};
const MEMBERS = [AMARA, LUCAS, PRIYA, MIRA];
const THREAD = [{
	id: "g0",
	author: PRIYA,
	time: "9:05 AM",
	lines: ["Morning! Slides are in the shared drive."]
}, {
	id: "g1",
	author: AMARA,
	time: "9:12 AM",
	lines: ["Launch review moved to 4 PM.", "Can everyone still make it?"]
}, {
	id: "g2",
	author: LUCAS,
	time: "9:14 AM",
	lines: ["Works for me 👍"]
}, {
	id: "g3",
	time: "9:15 AM",
	lines: ["I'm in. Demo build is ready."]
}, {
	id: "g4",
	author: PRIYA,
	time: "9:21 AM",
	lines: ["Same. Big room is booked."]
}];
export default function Pattern() {
	const s = state({
		groups: THREAD,
		text: ""
	});
	// Element holders, filled as the log and the field are built below.
	const logRef = { current: null };
	const inputRef = { current: null };
	const empty = () => !s.text.trim();

	/* Keyed on the array, not its length: a follow-up joins your last group
	   and leaves the length unchanged. Scrolls once the new rows are in. */
	effect(() => {
		void s.groups;
		requestAnimationFrame(() => {
			const log = logRef.current;
			if (log) log.scrollTop = log.scrollHeight;
		});
	});

	/* A blurred input keeps its selection, so the emoji replaces it and the
     caret lands after it. Set here rather than after focus returns, because
     a Shift+click pick keeps the picker open. */
	const insert = emoji => {
		const field = inputRef.current;
		if (!field) return;
		const {
			value
		} = field;
		const start = field.selectionStart ?? value.length;
		const end = field.selectionEnd ?? start;
		const next = value.slice(0, start) + emoji + value.slice(end);
		const caret = start + emoji.length;
		field.value = next;
		field.setSelectionRange(caret, caret);
		s.text = next;
	};

	/* A fixed label, not a clock read, so the server render and the first
     client render agree. */
	const send = () => {
		if (empty()) return;
		const line = s.text.trim();
		const last = s.groups.at(-1);
		s.groups = last && !last.author ? [...s.groups.slice(0, -1), {
			...last,
			lines: [...last.lines, line]
		}] : [...s.groups, {
			id: `g${s.groups.length + 1}`,
			time: "Just now",
			lines: [line]
		}];
		s.text = "";
		inputRef.current?.focus();
	};
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("#launch-crew"), CardDescription("4 members"), CardAction(AvatarGroup({
		"aria-hidden": "true"
	}, MEMBERS.map(member => Avatar({
		size: "sm"
	}, AvatarImage({
		src: member.avatar,
		alt: ""
	}), AvatarFallback(member.initials)))))), el("div", {}, Separator(), CardContent({
		ref: logRef,
		role: "log",
		"aria-label": "Messages in #launch-crew",
		tabindex: 0,
		class: "max-h-160 overflow-y-auto"
	}, el("div", {
		class: "flex flex-col gap-6 pt-4"
	}, () => s.groups.map(group => Message({
		align: group.author ? "start" : "end"
	}, group.author &&
		/* Top-aligned beside the name line, so every group reads
		   the same way: who, when, then what. The header names the
		   sender, so the photo stays silent. */
		MessageAvatar({
			"aria-hidden": "true",
			class: "self-start"
		}, Avatar(AvatarImage({
			src: group.author.avatar,
			alt: ""
		}), AvatarFallback(group.author.initials))), MessageContent(MessageHeader(el("span", {
		class: "flex items-center gap-1.5"
	}, group.author ? [el("span", {
		class: "text-foreground"
	}, group.author.name), el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	})] :
	/* Your own groups show only the time, as chat apps
   do. The hidden word keeps the log from announcing
   a bare time. */
		el("span", {
			class: "sr-only"
		}, "You"), el("span", {
		class: "font-normal"
	}, group.time))), BubbleGroup({
		class: "w-full"
	}, group.lines.map((line) => Bubble({
		variant: group.author ? "muted" : "default"
	}, BubbleContent(line)))))))))), CardContent(InputGroup(inputRef.current = InputGroupInput({
		value: () => s.text,
		oninput: event => {
			s.text = event.target.value;
		},
		onkeydown: event => {
			/* Enter that confirms an IME composition is not a send. */
			if (event.key === "Enter" && !event.isComposing) send();
		},
		placeholder: "Message #launch-crew",
		"aria-label": "Message #launch-crew"
	}), InputGroupAddon({
		align: "inline-end"
	}, EmojiPicker({
		// Insert mode: a thunk holds no value, so picks never stick.
		value: () => null,
		"aria-label": "Add emoji",
		onEmojiSelect: ({
			value
		}) => insert(value)
	}, EmojiPickerTrigger({
		variant: "ghost",
		size: "icon-sm"
	}), EmojiPickerContent({
		side: "top",
		align: "end",
		returnFocus: inputRef
	})), Button({
		variant: () => empty() ? "ghost" : "default",
		size: "icon-sm",
		"aria-label": "Send message",
		"aria-disabled": () => String(empty()),
		onclick: send
	}, lucideIcon("send", Send, {
		"aria-hidden": "true"
	}))))));
}
