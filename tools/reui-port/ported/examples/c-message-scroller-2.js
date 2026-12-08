// Ported from ReUI's c-message-scroller-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, onDispose, list } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Bubble, BubbleContent, Button, Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle, Message, MessageAvatar, MessageContent, MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport, Spinner } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Sparkles } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const VIEWER_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80";
const REPLY_ID = "th_7c1x8p_reply";
const SETTLED = [{
	id: "th_7c1x8p_1",
	role: "user",
	author: "Jonas Weber",
	text: "I want to reproduce the refund 500 locally before we patch anything."
}, {
	id: "th_7c1x8p_2",
	role: "assistant",
	author: "Nimbus",
	text: "Point the Stripe CLI at your local endpoint and trigger charge.refunded.\n\nA dashboard style refund arrives with no payment_intent, which is the exact shape production is failing on."
}, {
	id: "th_7c1x8p_3",
	role: "user",
	author: "Jonas Weber",
	text: "The CLI payload has a payment_intent on it though."
}, {
	id: "th_7c1x8p_4",
	role: "assistant",
	author: "Nimbus",
	text: "That is the default fixture. Override the field to null and the handler takes the branch you care about.\n\nThe rest of the fixture can stay as it is, the failing helper reads that one field and nothing else."
}, {
	id: "th_7c1x8p_5",
	role: "user",
	author: "Jonas Weber",
	text: "Reproduced it, the 500 is right there in the log."
}, {
	id: "th_7c1x8p_6",
	role: "assistant",
	author: "Nimbus",
	text: "That log line is the lookup helper throwing, three frames above the response."
}, {
	id: "th_7c1x8p_7",
	role: "user",
	author: "Jonas Weber",
	text: "So what does the smallest safe fix look like?"
}];

/*
 * The reply is sliced out of one module scope string. A real client appends
 * decoded chunks instead, but the DOM churn the scroller has to absorb while a
 * row grows is the same either way.
 */
const REPLY = "Move the acknowledgement above the work. Verify the signature, return 200, then hand the event to a queue.\n\nAfter that a null payment_intent is a job that retries on your own backoff, and Stripe sees a healthy endpoint the whole time. It also means one slow refund lookup can no longer time the webhook out.";
export default function Pattern() {
	const s = state({
		length: 0
	});

	/*
	 * One timeout per slice rather than an interval: a backgrounded tab throttles
	 * timers instead of queueing a burst of them, so the stream resumes where it
	 * stopped instead of jumping.
	 */
	effect(() => {
		if (s.length >= REPLY.length) return;
		const id = window.setTimeout(() => {
			s.length += 4;
		}, 28);
		onDispose(() => window.clearTimeout(id));
	});
	const done = () => s.length >= REPLY.length;

	/* The in flight row reads the slice counter, so no state mirrors the text
	   that is already derivable from it. */
	const turns = [...SETTLED, {
		id: REPLY_ID,
		role: "assistant",
		author: "Nimbus",
		text: () => REPLY.slice(0, s.length)
	}];
	const PARAGRAPH = "whitespace-pre-wrap";
	/* A settled turn's paragraphs are static; the streaming turn keys its
	   paragraphs by position, so a chunk only updates the last one's text. */
	const paragraphs = (turn) => {
		if (typeof turn.text !== "function") {
			return turn.text.split("\n\n").map(paragraph => el("p", { class: PARAGRAPH }, paragraph));
		}
		const parts = () => turn.text().split("\n\n");
		return list(() => parts().map((_, index) => index), index => index, index => el("p", { class: PARAGRAPH }, () => parts()[index]));
	};
	return (
	/*
	 * The frame owns the height and the scroller fills it. Without a bounded
	 * parent there is no overflow to follow, and autoScroll has nothing to do
	 * because the page itself is doing the scrolling.
	 *
	 * [--card-spacing] restates what ReUI's Card defines and the stock one
	 * does not: the transcript pads itself with it.
	 */
		Card({
			class: "h-115 w-full max-w-2xl gap-0 overflow-hidden py-0 [--card-spacing:--spacing(6)]"
		}, CardHeader({
			class: "shrink-0 border-b py-4"
		}, CardTitle("Reproduce webhook failure"), CardAction(() => Badge({
			variant: done() ? "success-light" : "primary-light"
		}, done() ? "Answered" : "Working"))), CardContent({
			class: "min-h-0 flex-1 p-0"
		}, MessageScrollerProvider({
			autoScroll: true
		}, MessageScroller(MessageScrollerViewport({
			"aria-label": "Live agent run transcript"
		}, MessageScrollerContent({
			"aria-busy": () => String(!done()),
			class: "gap-5 p-(--card-spacing)"
		}, list(() => turns, turn => turn.id, turn => {
			const isUser = turn.role === "user";
			const isStreaming = () => turn.id === REPLY_ID && !done();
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
			}, paragraphs(turn), () => isStreaming() ? Spinner({
				class: "size-3",
				"aria-hidden": "true"
			}) : null)))));
		}))), el("p", {
			role: "status",
			"aria-live": "polite",
			class: "sr-only"
		}, () => done() ? "Reply complete" : "Nimbus is replying"), MessageScrollerButton({
			variant: "outline",
			class: "rounded-full shadow-sm"
		})))), CardFooter({
			class: "shrink-0 border-t py-4"
		}, Button({
			variant: "outline",
			size: "sm",
			onclick: () => {
				s.length = 0;
			}
		}, "Replay stream")))
	);
}
