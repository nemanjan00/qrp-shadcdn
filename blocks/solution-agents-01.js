/**
 * @block solution-agents-01
 * @title Agent directory
 * @description A gallery of AI agents a team can enable: cards with capability tags, run counts, an enable switch and a configure button.
 * @categories solution-agents, ai, solutions
 */
import { el, state } from "@nemanjan00/qrp";
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Switch } from "@nemanjan00/qrp-shadcdn";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Inbox, FileSearch, CalendarClock, Receipt } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ Inbox, FileSearch, CalendarClock, Receipt });
const AGENTS = [
	{ id: "triage", icon: I.Inbox, name: "Inbox triage", text: "Labels and routes incoming support mail.", tags: ["Email", "Routing"], runs: "1.2k/wk" },
	{ id: "research", icon: I.FileSearch, name: "Account research", text: "Briefs reps on a company before a call.", tags: ["CRM", "Web"], runs: "340/wk" },
	{ id: "scheduler", icon: I.CalendarClock, name: "Meeting scheduler", text: "Finds slots and sends invites.", tags: ["Calendar"], runs: "610/wk" },
	{ id: "expenses", icon: I.Receipt, name: "Expense checker", text: "Flags receipts that break policy.", tags: ["Finance"], runs: "95/wk" }
];

export default function SolutionAgents01() {
	const s = state({ enabled: { triage: true, scheduler: true } });
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8" },
		el("div", { class: "flex flex-col gap-1" },
			el("h2", { class: "text-2xl font-semibold tracking-tight" }, "Agents"),
			el("p", { class: "text-sm text-muted-foreground" }, () => `${Object.values(s.enabled).filter(Boolean).length} of ${AGENTS.length} enabled for your workspace`)),
		el("div", { class: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4" }, AGENTS.map((agent) => Card(
			CardHeader({ class: "flex flex-row items-start justify-between gap-3" },
				IconTile({ variant: "soft" }, agent.icon()),
				Switch({ checked: () => Boolean(s.enabled[agent.id]), onCheckedChange: (on) => {
					s.enabled = { ...s.enabled, [agent.id]: on };
				}, "aria-label": `Enable ${agent.name}` })),
			CardContent({ class: "flex flex-col gap-2" },
				CardTitle(agent.name),
				CardDescription(agent.text),
				el("div", { class: "flex flex-wrap gap-1.5" }, agent.tags.map((tag) => Badge({ variant: "outline" }, tag)))),
			CardFooter({ class: "mt-auto justify-between text-xs text-muted-foreground" },
				el("span", { class: "tabular-nums" }, agent.runs),
				Button({ variant: "ghost", size: "sm" }, "Configure"))))));
}
