/**
 * @block stats-01
 * @title KPI cards with sparklines
 * @description Four metric cards, each with value, change badge and a small trend line; a range toggle swaps the data set.
 * @categories stats, dashboard
 */
import { el, state, list } from "@nemanjan00/qrp";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartSparkline, ToggleGroup, ToggleGroupItem } from "@nemanjan00/qrp-shadcdn";

const series = (seed, length) => Array.from({ length }, (_, index) => ({ value: Math.round(50 + 30 * Math.sin((index + seed) / 2) + index * seed) }));
const DATA = {
	"7d": [
		{ id: "revenue", label: "Revenue", value: "$12,840", change: 4.2, points: series(1, 7) },
		{ id: "orders", label: "Orders", value: "318", change: -1.3, points: series(2, 7) },
		{ id: "visitors", label: "Visitors", value: "9,412", change: 8.9, points: series(3, 7) },
		{ id: "conversion", label: "Conversion", value: "3.4%", change: 0.4, points: series(0.5, 7) }
	],
	"30d": [
		{ id: "revenue", label: "Revenue", value: "$51,210", change: 12.5, points: series(1, 30) },
		{ id: "orders", label: "Orders", value: "1,290", change: 6.1, points: series(2, 30) },
		{ id: "visitors", label: "Visitors", value: "38,904", change: -2.2, points: series(3, 30) },
		{ id: "conversion", label: "Conversion", value: "3.3%", change: -0.1, points: series(0.5, 30) }
	]
};

export default function Stats01() {
	const s = state({ range: "7d" });
	return el("section", { class: "mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8" },
		el("div", { class: "flex flex-wrap items-center justify-between gap-2" },
			el("h2", { class: "text-lg font-semibold" }, "Performance"),
			ToggleGroup({ type: "single", variant: "outline", size: "sm", value: [s, "range"] },
				ToggleGroupItem({ value: "7d" }, "7 days"), ToggleGroupItem({ value: "30d" }, "30 days"))),
		el("div", { class: "grid gap-4 sm:grid-cols-2 lg:grid-cols-4" },
			list(() => DATA[s.range], (metric) => `${s.range}-${metric.id}`, (metric) => Card({ class: "gap-2" },
				CardHeader(
					CardDescription(metric.label),
					CardTitle({ class: "flex items-center justify-between gap-2 text-2xl tabular-nums" }, metric.value,
						Badge({ variant: metric.change >= 0 ? "secondary" : "destructive" }, `${metric.change >= 0 ? "+" : ""}${metric.change}%`))),
				CardContent(ChartSparkline({ data: metric.points, dataKey: "value", kind: "area", width: 240, height: 40, class: "h-10 w-full", color: metric.change >= 0 ? "var(--chart-2)" : "var(--destructive)" }))))));
}
