// Ported from ReUI's c-chart-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "Jan",
	desktop: 300
}, {
	month: "Feb",
	desktop: 550
}, {
	month: "Mar",
	desktop: 400
}, {
	month: "Apr",
	desktop: 630
}, {
	month: "May",
	desktop: 460
}, {
	month: "Jun",
	desktop: 780
}, {
	month: "Jul",
	desktop: 390
}, {
	month: "Aug",
	desktop: 925
}, {
	month: "Sep",
	desktop: 645
}, {
	month: "Oct",
	desktop: 530
}, {
	month: "Nov",
	desktop: 700
}, {
	month: "Dec",
	desktop: 270
}];
const chartConfig = {
	desktop: {
		label: "Desktop",
		color: "var(--chart-2)"
	}
};
export default function ChartBarPattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Website Traffic", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+8%")), CardDescription("Monthly visitor behavior patterns")), CardContent(ChartContainer({
		config: chartConfig
	}, BarChart({
		accessibilityLayer: true,
		data: chartData,
		margin: {
			top: 20,
			right: 12,
			bottom: 12,
			left: 12
		}
	}, el("defs", {}, el("pattern", {
		id: "chart4-elegant-dotted-pattern",
		x: "0",
		y: "0",
		width: "5",
		height: "5",
		patternUnits: "userSpaceOnUse"
	}, el("rect", {
		width: "5",
		height: "5",
		fill: "var(--color-desktop)",
		opacity: "0.1"
	}), el("circle", {
		cx: "5",
		cy: "5",
		r: "1.4",
		fill: "var(--color-desktop)",
		opacity: 0.6
	}))), XAxis({
		dataKey: "month",
		tickLine: false,
		axisLine: false,
		tickMargin: 8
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
		fill: "url(#chart4-elegant-dotted-pattern)",
		stroke: "var(--color-desktop)",
		strokeWidth: 1,
		radius: [4, 4, 4, 4]
	})))));
}
