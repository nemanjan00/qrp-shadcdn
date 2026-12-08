// Ported from ReUI's c-message-scroller-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, onDispose, list } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Bubble, BubbleContent, Button, Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, Marker, MarkerContent, Message, MessageAvatar, MessageContent, MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, MessageScrollerViewport, Spinner, useMessageScrollerScrollable } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Sparkles } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const VIEWER_AVATAR = "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80";
const INITIAL_VISIBLE = 6;

/*
 * Sixteen rows against a six row window, so there is real history to reveal
 * and the restored position is somewhere in the middle rather than at an edge
 * where any implementation would look correct.
 */
const HISTORY = [{
	id: "th_5p3w9k_1",
	role: "user",
	author: "Jonas Weber",
	text: "Pulling up ticket 4821. The customer says their exports have been empty since Friday."
}, {
	id: "th_5p3w9k_2",
	role: "assistant",
	author: "Nimbus",
	text: "Empty, not failing. Every job in that window finished with a zero row result."
}, {
	id: "th_5p3w9k_3",
	role: "user",
	author: "Jonas Weber",
	text: "Same workspace every time?"
}, {
	id: "th_5p3w9k_4",
	role: "assistant",
	author: "Nimbus",
	text: "One workspace, ws_3311. No other account shows the pattern."
}, {
	id: "th_5p3w9k_5",
	role: "user",
	author: "Jonas Weber",
	text: "What changed for them on Friday?"
}, {
	id: "th_5p3w9k_6",
	role: "assistant",
	author: "Nimbus",
	text: "They moved their default view onto a saved filter whose date range ends last Thursday."
}, {
	id: "th_5p3w9k_7",
	role: "user",
	author: "Jonas Weber",
	text: "So the export is right and the filter is wrong."
}, {
	id: "th_5p3w9k_8",
	role: "assistant",
	author: "Nimbus",
	text: "Right for the filter, yes. The export inherits the active view, and that view now excludes everything recent."
}, {
	id: "th_5p3w9k_9",
	role: "user",
	author: "Jonas Weber",
	text: "Does the interface show them that range anywhere?"
}, {
	id: "th_5p3w9k_10",
	role: "assistant",
	author: "Nimbus",
	text: "Only inside the filter chip, which is collapsed by default at their screen width."
}, {
	id: "th_5p3w9k_11",
	role: "user",
	author: "Jonas Weber",
	text: "That is the actual bug then."
}, {
	id: "th_5p3w9k_12",
	role: "assistant",
	author: "Nimbus",
	text: "It is at least why nobody caught it. The export dialog does show a row count, but it renders after the request, so a zero reads as loading."
}, {
	id: "th_5p3w9k_13",
	role: "user",
	author: "Jonas Weber",
	text: "Can we tell them what to change today?"
}, {
	id: "th_5p3w9k_14",
	role: "assistant",
	author: "Nimbus",
	text: "Clear the saved range on the view, or export from the unfiltered table. Either one gives them Friday onward straight away."
}, {
	id: "th_5p3w9k_15",
	role: "user",
	author: "Jonas Weber",
	text: "Send that, then flag the dialog for the product review."
}, {
	id: "th_5p3w9k_16",
	role: "assistant",
	author: "Nimbus",
	text: "Sent, and the dialog is on the review list with a screenshot attached.\n\nI left a note on the ticket too, so the next person reads the filter before they open the worker logs."
}];

/*
 * The chip sits outside the scroll frame but inside the Provider. Every hook
 * resolves through that context, so a control in the header still has to be a
 * descendant of it.
 */
function HistoryChip() {
	// No node: the hook resolves the latest provider, which is created (just
	// after this chip is built) around it. Its getters are reactive.
	const scrollable = useMessageScrollerScrollable();
	return Badge({
		variant: "info-light"
	}, () => scrollable.start ? "Earlier messages above" : "Top of thread");
}
export default function Pattern() {
	const s = state({
		visibleCount: INITIAL_VISIBLE,
		loading: false
	});
	const loadTimer = {
		current: null
	};
	onDispose(() => {
		if (loadTimer.current !== null) window.clearTimeout(loadTimer.current);
	});

	/*
   * The window is a slice taken during render, so loading earlier messages is
   * only a longer slice. That is the same shape a cursor paginated endpoint
   * produces, and it keeps the already mounted rows identical.
   */
	const visible = () => HISTORY.slice(-s.visibleCount);
	const allLoaded = () => s.visibleCount >= HISTORY.length;

	/* The delay is a real beat rather than decoration, so the restored scroll
     position is measured against rows that arrived after a paint. */
	function loadEarlier() {
		if (s.loading || allLoaded()) return;
		s.loading = true;
		loadTimer.current = window.setTimeout(() => {
			loadTimer.current = null;
			s.visibleCount = Math.min(s.visibleCount + 5, HISTORY.length);
			s.loading = false;
		}, 700);
	}
	return (
	/*
     * The frame owns the height. Restoring a scroll position only means
     * something while the reader is inside a bounded region, so a card that
     * grew with its content would have nothing to preserve.
     */
		Card({
			class: "h-110 w-full max-w-2xl gap-0 overflow-hidden py-0 [--card-spacing:--spacing(6)]"
		}, MessageScrollerProvider(CardHeader({
			class: "shrink-0 border-b py-4"
		}, CardTitle("Support escalation"), CardDescription({
			class: "flex items-center gap-2"
		}, HistoryChip(), el("span", {}, () => visible().length, " of ", HISTORY.length, " messages")), CardAction(Button({
			variant: "outline",
			size: "sm",
			disabled: () => s.loading || allLoaded(),
			onclick: loadEarlier
		}, () => s.loading ? Spinner({
			class: "size-3",
			"aria-hidden": "true"
		}) : null, () => allLoaded() ? "All loaded" : "Load earlier"))), CardContent({
			class: "min-h-0 flex-1 p-0"
		}, MessageScroller(MessageScrollerViewport({
			"aria-label": "Support escalation transcript"
		}, MessageScrollerContent({
			class: "gap-5 p-(--card-spacing)"
		}, list(visible, turn => turn.id, turn => {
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
		}), MessageScrollerItem({
			scrollAnchor: false
		}, Marker({
			variant: "separator"
		}, MarkerContent("Escalated to Sam Okafor"))))), MessageScrollerButton({
			variant: "outline",
			class: "rounded-full shadow-sm"
		})))))
	);
}
