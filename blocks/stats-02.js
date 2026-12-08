/**
 * @block stats-02
 * @title Goal progress panel
 * @description A grouped stats panel: headline number with target, progress bars for three goals and a footer of secondary figures.
 * @categories stats, dashboard
 */
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Progress, Separator } from "@nemanjan00/qrp-shadcdn";

const GOALS = [
	{ label: "New customers", current: 184, target: 250 },
	{ label: "Expansion revenue", current: 42, target: 60, unit: "k" },
	{ label: "Support CSAT", current: 92, target: 95, unit: "%" }
];
const FOOTER = [["Churned", "11"], ["Trials", "64"], ["NPS", "+41"]];

export default function Stats02() {
	return el("section", { class: "mx-auto w-full max-w-xl px-4 py-8" },
		Card(
			CardHeader(CardDescription("Quarter to date"), CardTitle({ class: "text-3xl tabular-nums" }, "$318,400"),
				el("p", { class: "text-sm text-muted-foreground" }, "78% of the $410k target with 23 days left")),
			CardContent({ class: "flex flex-col gap-5" }, GOALS.map((goal) => {
				const percent = Math.round((goal.current / goal.target) * 100);
				return el("div", { class: "flex flex-col gap-2" },
					el("div", { class: "flex items-center justify-between text-sm" },
						el("span", {}, goal.label),
						el("span", { class: "text-muted-foreground tabular-nums" }, `${goal.current}${goal.unit || ""} / ${goal.target}${goal.unit || ""}`)),
					Progress({ value: percent, "aria-label": `${goal.label}: ${percent}%` }));
			})),
			Separator(),
			CardFooter({ class: "grid grid-cols-3 gap-4" }, FOOTER.map(([label, value]) => el("div", { class: "flex flex-col" },
				el("span", { class: "text-xs text-muted-foreground" }, label),
				el("span", { class: "text-lg font-semibold tabular-nums" }, value))))));
}
