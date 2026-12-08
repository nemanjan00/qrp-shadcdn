/**
 * @block flow-01
 * @title Automation flow builder
 * @description A vertical automation flow: trigger, conditions and actions as connected step cards, each with an editable summary, plus insert-step buttons between them.
 * @categories flow, automation, workflow
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@nemanjan00/qrp-shadcdn";
import { Zap, Filter, Mail, MessageSquare, Plus, Trash2 } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Zap, Filter, Mail, MessageSquare, Plus, Trash2 });
const KINDS = {
	trigger: { icon: I.Zap, label: "Trigger", tint: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
	condition: { icon: I.Filter, label: "Condition", tint: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
	email: { icon: I.Mail, label: "Send email", tint: "bg-violet-500/15 text-violet-700 dark:text-violet-300" },
	chat: { icon: I.MessageSquare, label: "Post to chat", tint: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" }
};
const DEFAULT_TEXT = { condition: "Plan is Business or higher", email: "Send the onboarding sequence", chat: "Notify #sales" };

export default function Flow01() {
	const s = state({ next: 4, steps: [
		{ id: 1, kind: "trigger", text: "When a trial starts" },
		{ id: 2, kind: "condition", text: "Company size over 50" },
		{ id: 3, kind: "chat", text: "Post to #sales with the account owner" }
	] });
	const insert = (index, kind) => {
		const step = { id: s.next, kind, text: DEFAULT_TEXT[kind] };
		s.next += 1;
		s.steps = s.steps.slice(0, index + 1).concat([step], s.steps.slice(index + 1));
	};
	const remove = (id) => {
		s.steps = s.steps.filter((step) => step.id !== id);
	};
	const adder = (index) => el("div", { class: "flex flex-col items-center" },
		el("div", { class: "h-4 w-px bg-border" }),
		DropdownMenu(
			DropdownMenuTrigger(Button({ variant: "outline", size: "icon-xs", class: "rounded-full", "aria-label": "Insert step" }, I.Plus())),
			DropdownMenuContent(["condition", "email", "chat"].map((kind) => DropdownMenuItem({ onSelect: () => insert(index, kind) }, KINDS[kind].icon(), KINDS[kind].label)))),
		el("div", { class: "h-4 w-px bg-border" }));
	return el("section", { class: "mx-auto flex w-full max-w-md flex-col items-stretch px-4 py-8" },
		list(() => s.steps, (step) => step.id, (step) => {
			const kind = KINDS[step.kind];
			return [
				Card({ class: "gap-0 py-3" }, CardContent({ class: "flex items-center gap-3 px-3" },
					el("span", { class: `flex size-9 shrink-0 items-center justify-center rounded-md ${kind.tint}` }, kind.icon({ class: "size-4" })),
					el("div", { class: "flex min-w-0 flex-1 flex-col" },
						Badge({ variant: "outline", class: "w-fit text-[10px] uppercase" }, kind.label),
						el("span", { class: "truncate text-sm" }, step.text)),
					step.kind === "trigger" ? null : Button({ variant: "ghost", size: "icon-sm", "aria-label": "Remove step", onclick: () => remove(step.id) }, I.Trash2()))),
				adder(s.steps.findIndex((entry) => entry.id === step.id))
			];
		}),
		el("p", { class: "text-center text-xs text-muted-foreground" }, () => `${s.steps.length} steps · runs on every new trial`));
}
