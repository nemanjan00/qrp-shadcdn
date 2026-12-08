/**
 * @block ai-usage-01
 * @title Token usage dashboard
 * @description Monthly AI usage: quota progress, cost to date, a stacked bar chart of input/output tokens per day and a per-model breakdown table.
 * @categories ai-usage, ai, billing, dashboard
 */
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, Progress, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, XAxis } from "@nemanjan00/qrp-shadcdn";

const QUOTA = 50;
const DAYS = Array.from({ length: 14 }, (_, index) => ({ day: `Jan ${index + 2}`, input: 1.2 + ((index * 7) % 5) * 0.4, output: 0.6 + ((index * 3) % 4) * 0.3 }));
const USED = DAYS.reduce((sum, day) => sum + day.input + day.output, 0);
const MODELS = [
	{ name: "Large", tokens: "14.1M", cost: "$141.00" },
	{ name: "Medium", tokens: "11.8M", cost: "$35.40" },
	{ name: "Small", tokens: "6.3M", cost: "$3.15" }
];
const config = { input: { label: "Input", color: "var(--chart-1)" }, output: { label: "Output", color: "var(--chart-2)" } };

export default function AiUsage01() {
	return el("section", { class: "mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 md:grid-cols-3" },
		Card(
			CardHeader(CardDescription("Tokens this month"), CardTitle({ class: "text-2xl tabular-nums" }, `${USED.toFixed(1)}M / ${QUOTA}M`)),
			CardContent({ class: "flex flex-col gap-2" },
				Progress({ value: (USED / QUOTA) * 100, "aria-label": "Quota used" }),
				el("p", { class: "text-xs text-muted-foreground" }, `${Math.round((USED / QUOTA) * 100)}% of the monthly quota · resets Feb 1`))),
		Card(
			CardHeader(CardDescription("Spend to date"), CardTitle({ class: "text-2xl tabular-nums" }, "$179.55")),
			CardContent(el("p", { class: "text-xs text-muted-foreground" }, "Projected $312 by month end, under the $400 budget."))),
		Card(
			CardHeader(CardDescription("Requests"), CardTitle({ class: "text-2xl tabular-nums" }, "48,210")),
			CardContent(el("p", { class: "text-xs text-muted-foreground" }, "p95 latency 1.8 s · error rate 0.3%"))),
		Card({ class: "min-w-0 md:col-span-2" },
			CardHeader(CardTitle("Daily tokens"), CardDescription("Millions, input vs output")),
			CardContent(ChartContainer({ config, class: "h-64 w-full" },
				BarChart({ data: DAYS, accessibilityLayer: true },
					CartesianGrid({ vertical: false }),
					XAxis({ dataKey: "day", tickLine: false, axisLine: false, tickFormatter: (value) => value.replace("Jan ", "") }),
					ChartTooltip({ content: ChartTooltipContent() }),
					ChartLegend({ content: ChartLegendContent() }),
					Bar({ dataKey: "input", stackId: "a", fill: "var(--color-input)" }),
					Bar({ dataKey: "output", stackId: "a", fill: "var(--color-output)", radius: [4, 4, 0, 0] }))))),
		Card({ class: "min-w-0" },
			CardHeader(CardTitle("By model")),
			CardContent({ class: "overflow-x-auto" }, Table(
				TableHeader(TableRow(TableHead("Model"), TableHead({ class: "text-right" }, "Tokens"), TableHead({ class: "text-right" }, "Cost"))),
				TableBody(MODELS.map((model) => TableRow(TableCell(model.name), TableCell({ class: "text-right tabular-nums" }, model.tokens), TableCell({ class: "text-right tabular-nums" }, model.cost))))))));
}
