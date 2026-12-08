// Ported from ReUI's c-chart-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingDown as LucideTrendingDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "Jan",
	desktop: 340,
	mobile: 180
}, {
	month: "Feb",
	desktop: 870,
	mobile: 420
}, {
	month: "Mar",
	desktop: 510,
	mobile: 280
}, {
	month: "Apr",
	desktop: 620,
	mobile: 350
}, {
	month: "May",
	desktop: 450,
	mobile: 240
}, {
	month: "Jun",
	desktop: 780,
	mobile: 390
}];
const chartConfig = {
	desktop: {
		label: "Desktop",
		color: "var(--chart-1)"
	},
	mobile: {
		label: "Mobile",
		color: "var(--chart-2)"
	}
};
export default function ChartBarPattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("User Acquisition", Badge({
		variant: "destructive-light",
		class: "ml-2"
	}, lucideIcon("trending-down", LucideTrendingDown, {
		"aria-hidden": "true"
	}), "-15%")), CardDescription("Quarterly user growth tracking")), CardContent(ChartContainer({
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
		id: "chart3-diagonal-stripe-pattern",
		patternUnits: "userSpaceOnUse",
		width: "8",
		height: "8"
	}, el("rect", {
		width: "8",
		height: "8",
		fill: "var(--color-desktop)",
		opacity: "0.1"
	}), el("path", {
		d: "M0,8 L8,0 M4,12 L12,4 M-4,4 L4,-4",
		stroke: "var(--color-desktop)",
		strokeWidth: "1.5",
		opacity: "0.6"
	}), el("path", {
		d: "M2,10 L10,2 M6,14 L14,6 M-2,6 L6,-2",
		stroke: "var(--color-desktop)",
		strokeWidth: "1",
		opacity: "0.3"
	})), el("linearGradient", {
		id: "bar-gradient",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.9"
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.6"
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
		fill: "url(#chart3-diagonal-stripe-pattern)",
		stroke: "var(--color-desktop)",
		strokeWidth: 1,
		radius: [4, 4, 4, 4]
	}), Bar({
		dataKey: "mobile",
		fill: "var(--color-mobile)",
		stroke: "var(--color-mobile)",
		strokeWidth: 1,
		radius: [4, 4, 4, 4]
	})))));
}
