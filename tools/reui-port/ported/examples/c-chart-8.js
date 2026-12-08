// Ported from ReUI's c-chart-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingDown as LucideTrendingDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "Jan",
	desktop: 340
}, {
	month: "Feb",
	desktop: 870
}, {
	month: "Mar",
	desktop: 510
}, {
	month: "Apr",
	desktop: 620
}, {
	month: "May",
	desktop: 450
}, {
	month: "Jun",
	desktop: 780
}, {
	month: "Jul",
	desktop: 390
}, {
	month: "Aug",
	desktop: 920
}, {
	month: "Sep",
	desktop: 640
}, {
	month: "Oct",
	desktop: 530
}, {
	month: "Nov",
	desktop: 800
}, {
	month: "Dec",
	desktop: 270
}];
const chartConfig = {
	desktop: {
		label: "Desktop",
		color: "var(--chart-5)"
	}
};
const True3DBar = props => {
	const {
		fill,
		x,
		y,
		width,
		height
	} = props;
	const barX = x;
	const barY = y;
	const barWidth = width;
	const barHeight = height;

	// 3D perspective parameters
	const depth = Math.min(barWidth * 0.3, 15); // Maximum depth of 15px

	return el("g", {}, el("rect", {
		x: barX + depth,
		y: barY - depth,
		width: barWidth,
		height: barHeight,
		fill: fill,
		opacity: "0.6",
		rx: "3"
	}), el("polygon", {
		points: `${barX + barWidth + 3},${barY - 3} ${barX + barWidth + depth - 3},${barY - depth + 3} ${barX + barWidth + depth - 3},${barY + barHeight - depth - 3} ${barX + barWidth + 3},${barY + barHeight - 3}`,
		fill: fill,
		opacity: "0.7"
	}), el("polygon", {
		points: `${barX + 3},${barY - 3} ${barX + barWidth - 3},${barY - 3} ${barX + barWidth + depth - 3},${barY - depth + 3} ${barX + depth + 3},${barY - depth + 3}`,
		fill: fill,
		opacity: "0.8"
	}), el("rect", {
		x: barX,
		y: barY,
		width: barWidth,
		height: barHeight,
		fill: fill,
		rx: "3"
	}));
};
export default function Chart3D() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Financial Forecast", Badge({
		variant: "destructive-light",
		class: "ml-2"
	}, lucideIcon("trending-down", LucideTrendingDown, {
		"aria-hidden": "true"
	}), "+8.2%")), CardDescription("Projected vs actual revenue growth")), CardContent(ChartContainer({
		config: chartConfig
	}, BarChart({
		accessibilityLayer: true,
		data: chartData,
		margin: {
			top: 40,
			right: 40,
			bottom: 20,
			left: 20
		},
		barCategoryGap: "20%"
	}, XAxis({
		dataKey: "month",
		tickLine: false,
		axisLine: false,
		tickMargin: 12
	}), ChartTooltip({
		cursor: false,
		content: ChartTooltipContent({
			indicator: "dot",
			class: "min-w-40 gap-2.5",
			labelFormatter: value => {
				return el("div", {
					class: "border-border/50 mb-0.5 flex flex-col gap-0.5 border-b pb-2"
				}, el("span", {
					class: "text-xs font-medium"
				}, value, " 2024"));
			},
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
				class: "text-foreground font-semibold"
			}, Number(value).toLocaleString()))
		})
	}), Bar({
		dataKey: "desktop",
		fill: "var(--color-desktop)",
		shape: True3DBar
	})))));
}
