/**
 * @block solution-ai-ops-01
 * @title Model monitoring
 * @description An AI operations overview: latency, error rate and cost tiles, a latency trend line chart by model and an alert list.
 * @categories solution-ai-ops, ai, monitoring, dashboard
 */
import { el } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, Line, LineChart, XAxis, YAxis } from "@nemanjan00/qrp-shadcdn";

const HOURS = Array.from({ length: 12 }, (_, index) => ({ hour: `${String(index * 2).padStart(2, "0")}:00`, large: 1.6 + Math.sin(index / 2) * 0.4, small: 0.5 + Math.cos(index / 3) * 0.15 }));
const config = { large: { label: "Large model", color: "var(--chart-1)" }, small: { label: "Small model", color: "var(--chart-2)" } };
const TILES = [["p95 latency", "1.9 s", "+0.2 s"], ["Error rate", "0.42%", "−0.1 pt"], ["Cost today", "$214", "on budget"]];
const ALERTS = [["warning", "Large model p95 above 2 s for 10 min", "08:12"], ["info", "Small model rollout reached 50%", "07:40"]];

export default function SolutionAiOps01() {
	return el("section", { class: "mx-auto grid w-full max-w-6xl gap-4 px-4 py-8 md:grid-cols-3" },
		TILES.map(([label, value, note]) => Card(CardHeader(CardDescription(label), CardTitle({ class: "text-2xl tabular-nums" }, value)), CardContent(el("span", { class: "text-xs text-muted-foreground" }, note)))),
		Card({ class: "min-w-0 md:col-span-2" },
			CardHeader(CardTitle("Latency by model"), CardDescription("Seconds, last 24 hours")),
			CardContent(ChartContainer({ config, class: "h-64 w-full" },
				LineChart({ data: HOURS, accessibilityLayer: true, margin: { left: 4, right: 8 } },
					CartesianGrid({ vertical: false }),
					XAxis({ dataKey: "hour", tickLine: false, axisLine: false }),
					YAxis({ tickLine: false, axisLine: false, width: 32 }),
					ChartTooltip({ content: ChartTooltipContent() }),
					ChartLegend({ content: ChartLegendContent() }),
					Line({ dataKey: "large", stroke: "var(--color-large)", strokeWidth: 2, dot: false, type: "monotone" }),
					Line({ dataKey: "small", stroke: "var(--color-small)", strokeWidth: 2, dot: false, type: "monotone" }))))),
		Card(
			CardHeader(CardTitle("Alerts")),
			CardContent(el("ul", { class: "flex flex-col gap-3" }, ALERTS.map(([level, text, time]) => el("li", { class: "flex flex-col gap-1 text-sm" },
				el("div", { class: "flex items-center gap-2" }, Badge({ variant: level === "warning" ? "destructive" : "secondary", class: "capitalize" }, level), el("span", { class: "text-xs text-muted-foreground" }, time)),
				el("span", {}, text)))))));
}
