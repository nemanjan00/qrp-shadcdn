// Ported from ReUI's c-chart-20 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartLabel, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, Pie, PieChart } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	status: "completed",
	count: 186,
	fill: "var(--color-completed)"
}, {
	status: "inProgress",
	count: 94,
	fill: "var(--color-inProgress)"
}, {
	status: "pending",
	count: 62,
	fill: "var(--color-pending)"
}, {
	status: "cancelled",
	count: 28,
	fill: "var(--color-cancelled)"
}];
const totalTasks = chartData.reduce((sum, d) => sum + d.count, 0);
const completionRate = Math.round(chartData[0].count / totalTasks * 100);
const chartConfig = {
	count: {
		label: "Tasks"
	},
	completed: {
		label: "Completed",
		color: "var(--chart-1)"
	},
	inProgress: {
		label: "In Progress",
		color: "var(--chart-2)"
	},
	pending: {
		label: "Pending",
		color: "var(--chart-3)"
	},
	cancelled: {
		label: "Cancelled",
		color: "var(--chart-5)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader({
		class: "items-center pb-0"
	}, CardTitle("Task Status"), CardDescription("Current sprint task breakdown")), CardContent({
		class: "flex-1 pb-0"
	}, ChartContainer({
		config: chartConfig,
		class: "mx-auto aspect-square max-h-[280px]"
	}, PieChart({
		accessibilityLayer: true
	}, ChartTooltip({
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
			nameKey: "status"
		}),
		class: "-translate-y-2"
	}), Pie({
		data: chartData,
		dataKey: "count",
		nameKey: "status",
		innerRadius: 60,
		cornerRadius: 5,
		paddingAngle: 3,
		stroke: "var(--background)",
		strokeWidth: 3
	}, ChartLabel({
		content: ({
			viewBox
		}) => {
			if (viewBox && "cx" in viewBox && "cy" in viewBox) {
				return el("text", {
					x: viewBox.cx,
					y: viewBox.cy,
					"text-anchor": "middle",
					"dominant-baseline": "middle"
				}, el("tspan", {
					x: viewBox.cx,
					y: viewBox.cy,
					class: "fill-foreground text-3xl font-bold tabular-nums"
				}, completionRate, "%"), el("tspan", {
					x: viewBox.cx,
					y: (viewBox.cy || 0) + 22,
					class: "fill-muted-foreground text-xs"
				}, "Completed"));
			}
		}
	}))))));
}
