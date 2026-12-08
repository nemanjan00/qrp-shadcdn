// Ported from ReUI's c-chart-21 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Cell, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, Pie, PieChart } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	priority: "critical",
	bugs: 14,
	fill: "url(#chart22-critical-pattern)"
}, {
	priority: "high",
	bugs: 28,
	fill: "var(--color-high)"
}, {
	priority: "medium",
	bugs: 42,
	fill: "url(#chart22-medium-pattern)"
}, {
	priority: "low",
	bugs: 36,
	fill: "var(--color-low)"
}];
const chartConfig = {
	bugs: {
		label: "Bugs"
	},
	critical: {
		label: "Critical",
		color: "var(--destructive)"
	},
	high: {
		label: "High",
		color: "var(--chart-4)"
	},
	medium: {
		label: "Medium",
		color: "var(--chart-3)"
	},
	low: {
		label: "Low",
		color: "var(--chart-5)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader({
		class: "items-center pb-0"
	}, CardTitle("Bug Priority"), CardDescription("Open issues by severity level")), CardContent({
		class: "flex-1 pb-0"
	}, ChartContainer({
		config: chartConfig,
		class: "mx-auto aspect-square max-h-[300px]"
	}, PieChart({
		accessibilityLayer: true
	}, el("defs", {}, el("pattern", {
		id: "chart22-critical-pattern",
		patternUnits: "userSpaceOnUse",
		width: "6",
		height: "6"
	}, el("rect", {
		width: "6",
		height: "6",
		fill: "var(--destructive)",
		opacity: "0.3"
	}), el("path", {
		d: "M0,6 L6,0 M-2,2 L2,-2 M4,8 L8,4",
		stroke: "var(--destructive)",
		"stroke-width": "1.5",
		opacity: "0.9"
	})), el("pattern", {
		id: "chart22-medium-pattern",
		patternUnits: "userSpaceOnUse",
		width: "5",
		height: "5"
	}, el("rect", {
		width: "5",
		height: "5",
		fill: "var(--chart-3)",
		opacity: "0.2"
	}), el("circle", {
		cx: "2.5",
		cy: "2.5",
		r: "1.2",
		fill: "var(--chart-3)",
		opacity: "0.7"
	}))), ChartTooltip({
		content: ChartTooltipContent({
			class: "min-w-40 gap-2.5",
			formatter: (value, name) => el("div", {
				class: "flex w-full items-center justify-between gap-2"
			}, el("div", {
				class: "flex items-center gap-1.5"
			}, el("div", {
				class: "h-2.5 w-2.5 shrink-0 rounded-xs bg-(--color-bg)",
				style: {
					"--color-bg": `var(--color-${name})`
				}
			}), el("span", {
				class: "text-muted-foreground"
			}, chartConfig[name]?.label || name)), el("span", {
				class: "text-foreground font-semibold tabular-nums"
			}, Number(value).toLocaleString()))
		})
	}), ChartLegend({
		content: ChartLegendContent({
			nameKey: "priority"
		}),
		class: "-translate-y-2"
	}), Pie({
		data: chartData,
		dataKey: "bugs",
		nameKey: "priority",
		innerRadius: 40,
		cornerRadius: 4,
		paddingAngle: 3,
		stroke: "var(--background)",
		strokeWidth: 3
	}, chartData.map(entry => Cell({
		fill: entry.fill
	})))))));
}
