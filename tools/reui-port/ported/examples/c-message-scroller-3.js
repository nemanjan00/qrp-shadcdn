// Ported from ReUI's c-message-scroller-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, onDispose, list } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Bubble, BubbleContent, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, Message, MessageAvatar, MessageContent, MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport } from "@nemanjan00/qrp-shadcdn";
import { ArrowUp, Sparkles } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const VIEWER_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80";
const SEEDED = [{
	id: "th_4b8t2v_1",
	role: "user",
	author: "Jonas Weber",
	text: "Draft the release notes for 3.4 from the merged pull requests."
}, {
	id: "th_4b8t2v_2",
	role: "assistant",
	author: "Nimbus",
	text: "Here is a first pass, grouped the way the changelog already reads.\n\nTwo entries need a decision from you. The webhook acknowledgement change is breaking for anyone parsing the 500, and the export worker change moves a default."
}, {
	id: "th_4b8t2v_3",
	role: "user",
	author: "Jonas Weber",
	text: "Keep the breaking one at the top."
}, {
	id: "th_4b8t2v_4",
	role: "assistant",
	author: "Nimbus",
	text: "Moved. Breaking changes lead, then features, then fixes.\n\nI also pulled the migration note out of the fix list, because the people who skip that section are the ones who need it."
}, {
	id: "th_4b8t2v_5",
	role: "assistant",
	author: "Nimbus",
	text: "The draft is in the shared doc. Ask for any section and I will rewrite it in place."
}];

/* Canned answers, taken in turn so a second send never repeats verbatim. */
const REPLIES = ["Pulled that into the draft. It sits under Breaking changes with the upgrade note directly beneath it.\n\nI kept the wording to a single line, since the detail belongs on the docs page the entry links to.", "Done, and I left the previous text beside it so you can compare the two.\n\nNothing else moved. The ordering rules are still breaking, then features, then fixes.", "That one needs a decision rather than an edit. The change sits behind a flag, so it reads as a feature for anyone who opts in and as nothing at all for everyone else.\n\nTell me which framing you want and I will write it both ways."];
export default function Pattern() {
	const s = state({
		sent: [],
		draft: ""
	});
	const replyTimer = {
		current: null
	};
	const replyCount = {
		current: 0
	};

	/*
   * Only the unmount half lives here. The next question clears the pending
   * timer inline, so a slow answer can never land after the tree is gone or
   * attach itself to a question the reader has already replaced.
   */
	onDispose(() => {
		if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
	});

	/*
   * The answer lands on a timer owned by a ref, not on an effect watching the
   * message list. An effect would rerun on every unrelated change to that list
   * and would have to guard itself out of answering its own output.
   */
	function handleSubmit(event) {
		event.preventDefault();
		const question = s.draft.trim();
		if (!question) return;

		/*
     * Row ids come off a counter that only ever climbs, so a send can never
     * reuse an id an earlier row still holds. Reused keys would remount the
     * rows above and throw away the scroll position the anchor just set.
     */
		const round = replyCount.current;
		replyCount.current += 1;
		s.draft = "";
		s.sent = [...s.sent, {
			id: `th_4b8t2v_q${round}`,
			role: "user",
			author: "Jonas Weber",
			text: question
		}];
		if (replyTimer.current !== null) window.clearTimeout(replyTimer.current);
		replyTimer.current = window.setTimeout(() => {
			replyTimer.current = null;
			s.sent = [...s.sent, {
				id: `th_4b8t2v_a${round}`,
				role: "assistant",
				author: "Nimbus",
				text: REPLIES[round % REPLIES.length]
			}];
		}, 900);
	}

	/* Only the sent rows live in state. Copying the seeded transcript into state
     as well would let a stale update rewrite rows that never change. */
	const turns = () => [...SEEDED, ...s.sent];
	return (
	/*
     * The frame owns the height, so the transcript overflows inside the card
     * rather than lengthening the page. An anchored turn needs somewhere to
     * move to, and a page tall enough to fit everything gives it nowhere.
     */
		Card({
			class: "h-120 w-full max-w-2xl gap-0 overflow-hidden py-0 [--card-spacing:--spacing(6)]"
		}, CardHeader({
			class: "shrink-0 border-b py-4"
		}, CardTitle("Q3 release notes draft"), CardDescription("Anchored turns, 64px peek")), CardContent({
			class: "min-h-0 flex-1 p-0"
		}, MessageScrollerProvider({
			scrollPreviousItemPeek: 64,
			scrollMargin: 16
		}, MessageScroller(MessageScrollerViewport({
			"aria-label": "Release notes thread"
		}, MessageScrollerContent({
			class: "gap-5 p-(--card-spacing)"
		}, list(turns, turn => turn.id, turn => {
			const isUser = turn.role === "user";
			return MessageScrollerItem({
				messageId: turn.id,
				scrollAnchor: isUser
			}, Message({
				align: isUser ? "end" : "start"
			}, MessageAvatar({
				class: "size-8"
			}, isUser ? Avatar(AvatarImage({
				src: VIEWER_AVATAR,
				alt: turn.author
			}), AvatarFallback("JW")) : [lucideIcon("sparkles", Sparkles, {
				"aria-hidden": "true",
				class: "text-muted-foreground size-4"
			}), el("span", {
				class: "sr-only"
			}, turn.author)]), MessageContent(Bubble({
				variant: isUser ? "muted" : "ghost",
				align: isUser ? "end" : "start"
			}, BubbleContent({
				class: "space-y-2"
			}, turn.text.split("\n\n").map(paragraph => el("p", {
				class: "whitespace-pre-wrap"
			}, paragraph)))))));
		}))), MessageScrollerButton({
			variant: "outline",
			class: "rounded-full shadow-sm"
		})))), CardFooter({
			class: "shrink-0 border-t py-4"
		}, el("form", {
			class: "w-full",
			onsubmit: handleSubmit
		}, InputGroup(InputGroupInput({
			"aria-label": "Message Nimbus",
			placeholder: "Ask about the 3.4 release notes",
			value: () => s.draft,
			oninput: event => {
				s.draft = event.target.value;
			}
		}), InputGroupAddon({
			align: "inline-end"
		}, InputGroupButton({
			type: "submit",
			size: "icon-sm",
			variant: "default",
			disabled: () => !s.draft.trim()
		}, lucideIcon("arrow-up", ArrowUp, {
			"aria-hidden": "true"
		}), el("span", {
			class: "sr-only"
		}, "Send")))))))
	);
}
