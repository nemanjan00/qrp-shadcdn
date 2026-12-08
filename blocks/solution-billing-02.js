/**
 * @block solution-billing-02
 * @title Revenue metrics
 * @description SaaS revenue metrics: MRR, net revenue retention, churn and ARPA tiles, a stacked bar chart of new, expansion and churned MRR, and a top-accounts list.
 * @categories solution-billing, billing, analytics, dashboard
 */
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";

const MONTHS = ["Aug", "Sep", "Oct", "Nov", "Dec", "Jan"].map((month, index) => ({ month, new: 8 + index * 1.5, expansion: 3 + (index % 3), churn: -(2 + (index % 2)) }));
const config = { new: { label: "New", color: "var(--chart-1)" }, expansion: { label: "Expansion", color: "var(--chart-2)" }, churn: { label: "Churn", color: "var(--chart-5)" } };
const TILES = [["MRR", "$184.2k", "+6.1%"], ["Net retention", "112%", "+2 pt"], ["Logo churn", "1.8%", "−0.3 pt"], ["ARPA", "$412", "+$9"]];
const ACCOUNTS = [["Brightwave", "$9.8k"], ["Morrow & Pike", "$7.1k"], ["Kestrel Labs", "$5.4k"]];

export default function SolutionBilling02() {
	return el("section", { class: "mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4" },
		TILES.map(([label, value, change]) => Card(CardHeader(CardDescription(label), CardTitle({ class: "flex items-baseline justify-between text-2xl tabular-nums" }, value, el("span", { class: "text-xs font-normal text-muted-foreground" }, change))))),
		Card({ class: "min-w-0 sm:col-span-2 lg:col-span-3" },
			CardHeader(CardTitle("MRR movement"), CardDescription("Thousands of dollars per month")),
			CardContent(ChartContainer({ config, class: "h-64 w-full" },
				BarChart({ data: MONTHS, accessibilityLayer: true, stackOffset: "sign" },
					CartesianGrid({ vertical: false }),
					XAxis({ dataKey: "month", tickLine: false, axisLine: false }),
					ChartTooltip({ content: ChartTooltipContent() }),
					ChartLegend({ content: ChartLegendContent() }),
					Bar({ dataKey: "new", stackId: "m", fill: "var(--color-new)" }),
					Bar({ dataKey: "expansion", stackId: "m", fill: "var(--color-expansion)" }),
					Bar({ dataKey: "churn", stackId: "m", fill: "var(--color-churn)" }))))),
		Card(
			CardHeader(CardTitle({ class: "text-base" }, "Top accounts")),
			CardContent(el("ol", { class: "flex flex-col gap-3 text-sm" }, ACCOUNTS.map(([name, mrr], index) => el("li", { class: "flex items-center gap-3" },
				el("span", { class: "flex size-6 items-center justify-center rounded-full bg-muted text-xs" }, String(index + 1)),
				el("span", { class: "flex-1" }, name),
				el("span", { class: "tabular-nums text-muted-foreground" }, mrr)))))));
}
