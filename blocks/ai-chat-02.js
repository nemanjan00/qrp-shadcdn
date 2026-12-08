/**
 * @block ai-chat-02
 * @title Chat app with conversation list
 * @description A two-pane chat layout: searchable conversation history on the left, the active thread with model picker and composer on the right.
 * @categories ai-chat, ai, app-shell
 */
import { el, state, list, when } from "@nemanjan00/qrp";
import { Button, Input, ScrollArea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Separator, Textarea } from "@nemanjan00/qrp-shadcdn";
import { MessageSquarePlus, Search, Send } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ MessageSquarePlus, Search, Send });
const THREADS = [
	{ id: "t1", title: "Quarterly report outline", when: "Today", messages: [["user", "Outline a Q1 report for the board."], ["assistant", "1. Highlights  2. Revenue  3. Product  4. Hiring  5. Risks and asks."]] },
	{ id: "t2", title: "SQL for churn cohort", when: "Yesterday", messages: [["user", "Cohort churn by signup month?"], ["assistant", "Group by date_trunc('month', signed_up_at) and count cancellations per month since signup."]] },
	{ id: "t3", title: "Rename the settings page", when: "Mon", messages: [["user", "Better name than Settings?"], ["assistant", "“Preferences” for personal options, “Workspace” for shared ones."]] }
];

export default function AiChat02() {
	const s = state({ active: "t1", query: "", draft: "", model: "balanced", extra: {} });
	const visible = () => THREADS.filter((thread) => thread.title.toLowerCase().includes(s.query.toLowerCase()));
	const thread = () => THREADS.find((entry) => entry.id === s.active);
	const messages = () => thread().messages.concat((s.extra[s.active] || []).map((text) => ["user", text]));
	return el("div", { class: "flex h-[600px] w-full overflow-hidden border-y md:border" },
		el("aside", { class: "hidden w-64 shrink-0 flex-col border-r md:flex" },
			el("div", { class: "flex flex-col gap-2 p-3" },
				Button({ variant: "outline", class: "justify-start" }, I.MessageSquarePlus(), "New chat"),
				el("div", { class: "relative" },
					I.Search({ class: "pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" }),
					Input({ placeholder: "Search chats", "aria-label": "Search chats", class: "pl-8", bind: [s, "query"] }))),
			Separator(),
			ScrollArea({ class: "flex-1" }, el("nav", { class: "flex flex-col gap-1 p-2", "aria-label": "Conversations" },
				list(visible, (entry) => entry.id, (entry) => el("button", {
					type: "button",
					class: () => `flex flex-col items-start rounded-md px-3 py-2 text-left text-sm hover:bg-muted ${s.active === entry.id ? "bg-muted" : ""}`,
					"aria-current": () => (s.active === entry.id ? "page" : null),
					onclick: () => {
						s.active = entry.id;
					}
				}, el("span", { class: "font-medium" }, entry.title), el("span", { class: "text-xs text-muted-foreground" }, entry.when)))))),
		el("section", { class: "flex min-w-0 flex-1 flex-col" },
			el("header", { class: "flex items-center justify-between gap-2 border-b px-4 py-2" },
				el("h2", { class: "truncate text-sm font-medium" }, () => thread().title),
				Select({ value: [s, "model"] },
					SelectTrigger({ size: "sm", class: "w-36", "aria-label": "Model" }, SelectValue()),
					SelectContent(SelectItem({ value: "fast" }, "Fast"), SelectItem({ value: "balanced" }, "Balanced"), SelectItem({ value: "deep" }, "Deep reasoning")))),
			el("div", { class: "flex flex-1 flex-col gap-3 overflow-y-auto p-4" },
				when(() => s.active, () => list(messages, (_, index) => index, ([role, text]) => el("div", {
					class: role === "user" ? "ml-auto max-w-[80%] rounded-2xl bg-primary px-4 py-2 text-sm text-primary-foreground" : "max-w-[80%] rounded-2xl bg-muted px-4 py-2 text-sm"
				}, text)))),
			el("form", { class: "flex items-end gap-2 border-t p-3", onsubmit: (event) => {
				event.preventDefault();
				const text = s.draft.trim();
				if (text) {
					s.extra = { ...s.extra, [s.active]: (s.extra[s.active] || []).concat([text]) };
					s.draft = "";
				}
			} },
			Textarea({ rows: 1, placeholder: "Reply…", "aria-label": "Reply", class: "min-h-10 resize-none", bind: [s, "draft"] }),
			Button({ type: "submit", size: "icon", "aria-label": "Send" }, I.Send()))));
}
