/**
 * @block agent-activity-02
 * @title Agent fleet overview
 * @description A table of running automations with owner, trigger, last run, success rate and a status badge, filterable by status.
 * @categories agent-activity, ai, list
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Tabs, TabsList, TabsTrigger } from "@nemanjan00/qrp-shadcdn";

const AGENTS = [
	{ id: 1, name: "Triage new issues", owner: "Platform", trigger: "On issue opened", last: "2 min ago", rate: 98, status: "healthy" },
	{ id: 2, name: "Weekly metrics digest", owner: "Growth", trigger: "Mondays 08:00", last: "3 days ago", rate: 100, status: "healthy" },
	{ id: 3, name: "Refund pre-check", owner: "Support", trigger: "On ticket tag", last: "14 min ago", rate: 87, status: "degraded" },
	{ id: 4, name: "Dependency upgrades", owner: "Platform", trigger: "Nightly", last: "Failed 6 h ago", rate: 61, status: "failing" }
];
const VARIANTS = { healthy: "secondary", degraded: "outline", failing: "destructive" };

export default function AgentActivity02() {
	const s = state({ filter: "all" });
	const visible = () => AGENTS.filter((agent) => s.filter === "all" || agent.status === s.filter);
	return el("section", { class: "mx-auto w-full max-w-5xl px-4 py-8" },
		Card(
			CardHeader({ class: "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" },
				CardTitle("Automations"),
				Tabs({ value: [s, "filter"] }, TabsList(["all", "healthy", "degraded", "failing"].map((value) => TabsTrigger({ value, class: "capitalize" }, value))))),
			CardContent(el("div", { class: "overflow-x-auto" }, Table({ class: "min-w-[640px]" },
				TableHeader(TableRow(TableHead("Agent"), TableHead("Owner"), TableHead("Trigger"), TableHead("Last run"), TableHead({ class: "text-right" }, "Success"), TableHead("Status"))),
				TableBody(list(visible, (agent) => agent.id, (agent) => TableRow(
					TableCell({ class: "font-medium" }, agent.name),
					TableCell(agent.owner),
					TableCell({ class: "text-muted-foreground" }, agent.trigger),
					TableCell({ class: "text-muted-foreground" }, agent.last),
					TableCell({ class: "text-right tabular-nums" }, `${agent.rate}%`),
					TableCell(Badge({ variant: VARIANTS[agent.status], class: "capitalize" }, agent.status))))))))));
}
