/**
 * @block solution-dev-ops-02
 * @title Service health grid
 * @description A status grid of services with uptime percentage, a 30-day uptime bar strip per service and an incident count, plus an overall status banner.
 * @categories solution-dev-ops, devops, status
 */
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardHeader, CardTitle, Tooltip, TooltipContent, TooltipTrigger } from "@nemanjan00/qrp-shadcdn";
import { CircleCheck } from "lucide";
import { icons } from "./lib/lucide.js";

const I = icons({ CircleCheck });
const SERVICES = [["API", 99.98, [12]], ["Dashboard", 100, []], ["Webhooks", 99.71, [4, 19]], ["Auth", 99.94, [22]]];
const DAYS = 30;

export default function SolutionDevOps02() {
	return el("section", { class: "mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex items-center gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4" },
			I.CircleCheck({ class: "size-5 text-emerald-600 dark:text-emerald-400" }),
			el("span", { class: "font-medium" }, "All systems operational")),
		Card(
			CardHeader(CardTitle("Last 30 days")),
			CardContent({ class: "flex flex-col gap-5" }, SERVICES.map(([name, uptime, bad]) => el("div", { class: "flex flex-col gap-2" },
				el("div", { class: "flex justify-between text-sm" }, el("span", { class: "font-medium" }, name), el("span", { class: "tabular-nums text-muted-foreground" }, `${uptime}% uptime`)),
				el("div", { class: "flex gap-0.5", role: "img", "aria-label": `${name}: ${bad.length} incident days in the last ${DAYS} days` },
					Array.from({ length: DAYS }, (_, day) => Tooltip(
						TooltipTrigger(el("span", { class: `h-8 flex-1 rounded-sm ${bad.includes(day) ? "bg-amber-500" : "bg-emerald-500/70"}` })),
						TooltipContent(bad.includes(day) ? `Day ${day + 1}: degraded` : `Day ${day + 1}: no incidents`)))))))));
}
