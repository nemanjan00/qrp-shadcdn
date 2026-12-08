/**
 * @block solution-analytics-01
 * @title Traffic analytics overview
 * @description A web analytics page: date-range tabs, visitors/pageviews/bounce tiles, an area chart of daily visitors and top-pages and top-sources lists with share bars.
 * @categories solution-analytics, analytics, dashboard
 */
import { el, state, when } from "@nemanjan00/qrp";
import { Area, AreaChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, Tabs, TabsList, TabsTrigger, XAxis } from "@nemanjan00/qrp-shadcdn";

const series = (days) => Array.from({ length: days }, (_, index) => ({ day: String(index + 1), visitors: Math.round(900 + 300 * Math.sin(index / 3) + index * 12) }));
const DATA = { "7": series(7), "30": series(30) };
const PAGES = [["/", 38], ["/pricing", 21], ["/docs/install", 14], ["/blog/real-dom", 9]];
const SOURCES = [["Search", 44], ["Direct", 27], ["Newsletter", 16], ["Social", 13]];
const config = { visitors: { label: "Visitors", color: "var(--chart-1)" } };

const shareList = (title, rows) => Card(
	CardHeader(CardTitle({ class: "text-base" }, title)),
	CardContent(el("ul", { class: "flex flex-col gap-2" }, rows.map(([label, share]) => el("li", { class: "relative flex justify-between overflow-hidden rounded-md px-2 py-1 text-sm" },
		el("span", { class: "absolute inset-y-0 left-0 bg-muted", style: `width: ${share}%`, "aria-hidden": "true" }),
		el("span", { class: "relative truncate" }, label),
		el("span", { class: "relative tabular-nums text-muted-foreground" }, `${share}%`))))));

export default function SolutionAnalytics01() {
	const s = state({ range: "30" });
	const total = () => DATA[s.range].reduce((sum, row) => sum + row.visitors, 0);
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex flex-wrap items-center justify-between gap-2" },
			el("h2", { class: "text-xl font-semibold" }, "Traffic"),
			Tabs({ value: [s, "range"] }, TabsList(TabsTrigger({ value: "7" }, "7 days"), TabsTrigger({ value: "30" }, "30 days")))),
		el("div", { class: "grid gap-4 sm:grid-cols-3" },
			Card(CardHeader(CardDescription("Visitors"), CardTitle({ class: "text-2xl tabular-nums" }, () => total().toLocaleString("en-US")))),
			Card(CardHeader(CardDescription("Pageviews"), CardTitle({ class: "text-2xl tabular-nums" }, () => Math.round(total() * 2.7).toLocaleString("en-US")))),
			Card(CardHeader(CardDescription("Bounce rate"), CardTitle({ class: "text-2xl tabular-nums" }, "41%")))),
		Card({ class: "min-w-0" },
			CardHeader(CardTitle("Daily visitors")),
			CardContent(when(() => s.range, (range) => ChartContainer({ config, class: "h-56 w-full" },
				AreaChart({ data: DATA[range], accessibilityLayer: true, margin: { left: 8, right: 8 } },
					CartesianGrid({ vertical: false }),
					XAxis({ dataKey: "day", tickLine: false, axisLine: false }),
					ChartTooltip({ content: ChartTooltipContent({ indicator: "line" }) }),
					Area({ dataKey: "visitors", type: "natural", fill: "var(--color-visitors)", fillOpacity: 0.3, stroke: "var(--color-visitors)" })))))),
		el("div", { class: "grid gap-4 md:grid-cols-2" }, shareList("Top pages", PAGES), shareList("Top sources", SOURCES)));
}
