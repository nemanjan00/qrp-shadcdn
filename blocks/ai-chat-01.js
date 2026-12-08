/**
 * @block ai-chat-01
 * @title Assistant chat panel
 * @description A chat thread with user and assistant bubbles, suggested prompts, a composer with send button and a simulated streaming reply.
 * @categories ai-chat, ai
 */
import { el, state, list, when, onDispose } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, Bubble, BubbleContent, Button, Card, CardContent, CardFooter, CardHeader, CardTitle, Message, MessageAvatar, MessageContent, Textarea } from "@nemanjan00/qrp-shadcdn";
import { ArrowUp, Sparkles } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ ArrowUp, Sparkles });
const SUGGESTIONS = ["Summarise last week's sign-ups", "Draft a release note", "Which plan should I pick?"];
const REPLY_WORDS = "Here is a short summary: sign-ups grew 18% week over week, mostly from the docs site. Trials converted at 31%, slightly above the monthly average.".split(" ");
const WORD_MS = 40;

export default function AiChat01() {
	const s = state({ draft: "", streaming: false, messages: [
		{ id: 1, role: "assistant", text: "Hi! Ask me about your workspace, or pick a suggestion below." }
	] });
	let timer = null;
	onDispose(() => clearTimeout(timer));
	const send = (text) => {
		const content = text.trim();
		if (!content || s.streaming) {
			return;
		}
		const id = s.messages.length + 1;
		s.messages = s.messages.concat([{ id, role: "user", text: content }, { id: id + 1, role: "assistant", text: "" }]);
		s.draft = "";
		s.streaming = true;
		const step = (index) => {
			if (index >= REPLY_WORDS.length) {
				s.streaming = false;
				return;
			}
			s.messages = s.messages.map((message) => (message.id === id + 1 ? { ...message, text: REPLY_WORDS.slice(0, index + 1).join(" ") } : message));
			timer = setTimeout(() => step(index + 1), WORD_MS);
		};
		step(0);
	};
	return el("div", { class: "flex justify-center px-4 py-8" },
		Card({ class: "flex h-[600px] w-full max-w-2xl flex-col" },
			CardHeader({ class: "border-b" }, CardTitle({ class: "flex items-center gap-2" }, I.Sparkles({ class: "size-4" }), "Assistant")),
			CardContent({ class: "flex flex-1 flex-col gap-4 overflow-y-auto", "aria-live": "polite" },
				list(() => s.messages, (message) => message.id, (message) => Message({ align: message.role === "user" ? "end" : "start" },
					message.role === "assistant" ? MessageAvatar(Avatar({ size: "sm" }, AvatarFallback("AI"))) : null,
					MessageContent(Bubble({ variant: message.role === "user" ? "default" : "muted" }, BubbleContent(() => message.text || "…"))))),
				when(() => s.messages.length === 1, () => el("div", { class: "mt-auto flex flex-wrap gap-2" },
					SUGGESTIONS.map((text) => Button({ variant: "outline", size: "sm", class: "h-auto py-1.5 whitespace-normal", onclick: () => send(text) }, text))))),
			CardFooter({ class: "border-t pt-4" },
				el("form", { class: "relative w-full", onsubmit: (event) => {
					event.preventDefault();
					send(s.draft);
				} },
				Textarea({ placeholder: "Message the assistant…", "aria-label": "Message", rows: 2, class: "min-h-16 resize-none pr-12", bind: [s, "draft"], onkeydown: (event) => {
					if (event.key === "Enter" && !event.shiftKey) {
						event.preventDefault();
						send(s.draft);
					}
				} }),
				Button({ type: "submit", size: "icon-sm", class: "absolute right-2 bottom-2", "aria-label": "Send", disabled: () => s.streaming || !s.draft.trim() }, I.ArrowUp())))));
}
