// Ported from ReUI's c-chart-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Area, AreaChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "January",
	visitors: 2400
}, {
	month: "February",
	visitors: 2850
}, {
	month: "March",
	visitors: 2600
}, {
	month: "April",
	visitors: 3100
}, {
	month: "May",
	visitors: 2900
}, {
	month: "June",
	visitors: 3400
}];
const chartConfig = {
	visitors: {
		label: "Visitors",
		color: "var(--chart-1)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Website Traffic", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+24.5%")), CardDescription("Monthly unique visitor trends")), CardContent(ChartContainer({
		config: chartConfig
	}, AreaChart({
		accessibilityLayer: true,
		data: chartData,
		margin: {
			top: 20,
			right: 0,
			bottom: 0,
			left: 0
		}
	}, el("defs", {}, el("linearGradient", {
		id: "chart13-gradient",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "5%",
		"stop-color": "var(--color-visitors)",
		"stop-opacity": 0.5
	}), el("stop", {
		offset: "95%",
		"stop-color": "var(--color-visitors)",
		"stop-opacity": 0.05
	})), el("pattern", {
		id: "chart13-stripe",
		patternUnits: "userSpaceOnUse",
		width: "6",
		height: "6"
	}, el("path", {
		d: "M0,6 L6,0",
		stroke: "var(--color-visitors)",
		strokeWidth: "0.8",
		opacity: "0.15"
	}))), CartesianGrid({
		vertical: false,
		strokeDasharray: "3 3"
	}), XAxis({
		dataKey: "month",
		tickLine: false,
		axisLine: false,
		tickMargin: 8,
		tickFormatter: value => value.slice(0, 3)
	}), ChartTooltip({
		cursor: false,
		content: ChartTooltipContent({
			indicator: "dot",
			class: "min-w-40 gap-2.5",
			labelFormatter: value => el("div", {
				class: "border-border/50 mb-0.5 border-b pb-2"
			}, el("span", {
				class: "text-xs font-medium"
			}, value, " 2024")),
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
	}), Area({
		dataKey: "visitors",
		type: "natural",
		fill: "url(#chart13-gradient)",
		stroke: "var(--color-visitors)",
		strokeWidth: 2
	})))));
}
