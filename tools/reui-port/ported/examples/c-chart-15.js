// Ported from ReUI's c-chart-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Area, AreaChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "January",
	connections: 48
}, {
	month: "February",
	connections: 62
}, {
	month: "March",
	connections: 62
}, {
	month: "April",
	connections: 85
}, {
	month: "May",
	connections: 85
}, {
	month: "June",
	connections: 110
}, {
	month: "July",
	connections: 110
}, {
	month: "August",
	connections: 135
}];
const chartConfig = {
	connections: {
		label: "Connections",
		color: "var(--chart-2)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Active Connections", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+257%")), CardDescription("Server connection pool over time")), CardContent(ChartContainer({
		config: chartConfig
	}, AreaChart({
		accessibilityLayer: true,
		data: chartData,
		margin: {
			top: 20,
			right: 2,
			bottom: 0,
			left: 2
		}
	}, el("defs", {}, el("pattern", {
		id: "chart15-dot-pattern",
		patternUnits: "userSpaceOnUse",
		width: "5",
		height: "5"
	}, el("rect", {
		width: "5",
		height: "5",
		fill: "var(--color-connections)",
		opacity: "0.08"
	}), el("circle", {
		cx: "2.5",
		cy: "2.5",
		r: "1",
		fill: "var(--color-connections)",
		opacity: "0.5"
	})), el("linearGradient", {
		id: "chart15-stroke-grad",
		x1: "0",
		y1: "0",
		x2: "1",
		y2: "0"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--color-connections)",
		"stop-opacity": 0.4
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--color-connections)",
		"stop-opacity": 1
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
		dataKey: "connections",
		type: "stepAfter",
		fill: "url(#chart15-dot-pattern)",
		stroke: "var(--color-connections)",
		strokeWidth: 2
	})))));
}
