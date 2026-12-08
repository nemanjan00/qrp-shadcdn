// Ported from ReUI's c-code-block-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, list, onDispose } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage } from "@nemanjan00/qrp-shadcdn";
import { CodeBlock, CodeBlockCopyButton, markdownFences } from "@nemanjan00/qrp-shadcdn/reui/code-block";
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@nemanjan00/qrp-shadcdn/reui/frame";
const reply = `Use the streaming helper, then render it:

\`\`\`tsx
const { messages } = useChat({ api: "/api/chat" })
\`\`\`

That keeps the transcript in sync.`;

/*
 * `markdownFences` flags a fence whose closing delimiter has not arrived as
 * `open`, which is what lets the transcript render the partial block mid
 * stream instead of dropping it until the closer lands.
 */
export default function Pattern() {
	const s = state({
		length: 0
	});
	effect(() => {
		const length = s.length;
		if (length >= reply.length) return;
		const id = window.setTimeout(() => {
			s.length = length + 4;
		}, 30);
		onDispose(() => window.clearTimeout(id));
	});
	const parts = () => markdownFences(reply.slice(0, s.length));
	const streaming = () => s.length < reply.length;
	return Frame({
		dense: true,
		class: "w-full max-w-2xl"
	}, FrameHeader(FrameTitle("Assistant"), FrameDescription("Generated responses may contain mistakes.")), FramePanel({
		class: "flex flex-col gap-4"
	}, el("div", {
		class: "flex gap-3"
	}, Avatar({
		class: "size-7 shrink-0 rounded-full"
	}, AvatarImage({
		src: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&dpr=2&q=80",
		alt: "Mira Stone"
	}), AvatarFallback({
		class: "text-[10px] font-medium"
	}, "MS")), el("p", {
		class: "pt-1 text-sm"
	}, "How do I stream chat messages?")), el("div", {
		class: "flex gap-3"
	}, Avatar({
		class: "size-7 shrink-0 rounded-full"
	}, AvatarFallback({
		class: "bg-muted text-muted-foreground text-[10px] font-medium"
	}, "AI")), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-2 pt-1"
	}, list(parts, (part, index) => `${index}:${part.type}`, part => part.type === "text" ? el("p", {
		class: "text-sm whitespace-pre-wrap"
	}, () => part.content) : CodeBlock({
		code: () => part.content,
		language: () => part.language,
		streaming: () => streaming() && part.open
	}, CodeBlockCopyButton()))))));
}
