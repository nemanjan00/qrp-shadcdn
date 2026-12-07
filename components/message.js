/**
 * components/message.js — Message: one turn of a conversation. A row with an
 * optional MessageAvatar and a MessageContent column holding bubbles,
 * attachments, a MessageHeader (name, time) and a MessageFooter (receipts,
 * actions). `align: "end"` reverses the row for an outgoing turn; consecutive
 * turns from one sender go in a MessageGroup.
 *
 *   Message({ align: "end" },
 *     MessageAvatar(Avatar(…)),
 *     MessageContent(Bubble(BubbleContent("Hi")), MessageFooter("Read 09:41")))
 *
 * https://ui.shadcn.com/docs/components/message
 */

import { part } from "../utils/index.js";

/** Consecutive turns from one sender, set tighter than the thread around them. */
export const MessageGroup = part("div", "message-group", "flex min-w-0 flex-col gap-2");

/** `Message({ align: "start" | "end" }, …)`: one turn. */
export const Message = part("div", "message", "group/message relative flex w-full min-w-0 gap-2 text-sm data-[align=end]:flex-row-reverse", {
	own: ["align"],
	data: (own) => ({ "data-align": own.align || "start" })
});

/** The sender's portrait, pinned to the bottom of the turn. */
export const MessageAvatar = part("div", "message-avatar", "flex w-fit min-w-8 shrink-0 items-center justify-center self-end overflow-hidden rounded-full bg-muted group-has-data-[slot=message-footer]/message:-translate-y-8");

/** The turn's column of bubbles, attachments, header and footer. */
export const MessageContent = part("div", "message-content", "flex w-full min-w-0 flex-col gap-2.5 wrap-break-word group-data-[align=end]/message:*:data-slot:self-end");

/** Metadata above the content (name, time). */
export const MessageHeader = part("div", "message-header", "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0");

/** Metadata below the content (receipts, actions); follows the row to the end. */
export const MessageFooter = part("div", "message-footer", "flex max-w-full min-w-0 items-center px-3 text-xs font-medium text-muted-foreground group-has-data-[variant=ghost]/message:px-0 group-data-[align=end]/message:justify-end");
