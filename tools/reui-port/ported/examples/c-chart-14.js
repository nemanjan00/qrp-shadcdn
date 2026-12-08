// Ported from ReUI's c-chart-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Area, AreaChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "January",
	organic: 1200,
	paid: 580,
	referral: 320
}, {
	month: "February",
	organic: 1450,
	paid: 620,
	referral: 380
}, {
	month: "March",
	organic: 1380,
	paid: 540,
	referral: 420
}, {
	month: "April",
	organic: 1650,
	paid: 710,
	referral: 460
}, {
	month: "May",
	organic: 1520,
	paid: 680,
	referral: 390
}, {
	month: "June",
	organic: 1800,
	paid: 750,
	referral: 510
}];
const chartConfig = {
	organic: {
		label: "Organic",
		color: "var(--chart-1)"
	},
	paid: {
		label: "Paid",
		color: "var(--chart-2)"
	},
	referral: {
		label: "Referral",
		color: "var(--chart-3)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Traffic Sources", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+18.3%")), CardDescription("Visitor acquisition by channel")), CardContent(ChartContainer({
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
	}, el("defs", {}, ["organic", "paid", "referral"].map(key => el("linearGradient", {
		id: `chart14-${key}`,
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "5%",
		"stop-color": `var(--color-${key})`,
		"stop-opacity": 0.5
	}), el("stop", {
		offset: "95%",
		"stop-color": `var(--color-${key})`,
		"stop-opacity": 0.1
	})))), CartesianGrid({
		vertical: false,
		strokeDasharray: "3 3"
	}), XAxis({
		dataKey: "month",
		tickLine: false,
		axisLine: false,
		tickMargin: 8,
		tickFormatter: value => value.slice(0, 3)
	}), ChartTooltip({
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
		dataKey: "referral",
		type: "natural",
		stackId: "1",
		fill: "url(#chart14-referral)",
		fillOpacity: 0.4,
		stroke: "var(--color-referral)",
		strokeWidth: 0.8,
		strokeDasharray: "3 3"
	}), Area({
		dataKey: "paid",
		type: "natural",
		stackId: "1",
		fill: "url(#chart14-paid)",
		fillOpacity: 0.4,
		stroke: "var(--color-paid)",
		strokeWidth: 0.8,
		strokeDasharray: "3 3"
	}), Area({
		dataKey: "organic",
		type: "natural",
		stackId: "1",
		fill: "url(#chart14-organic)",
		fillOpacity: 0.4,
		stroke: "var(--color-organic)",
		strokeWidth: 2
	})))));
}
