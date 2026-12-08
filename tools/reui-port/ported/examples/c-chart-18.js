// Ported from ReUI's c-chart-18 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Area, AreaChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "January",
	api: 1820,
	webhook: 1640
}, {
	month: "February",
	api: 2340,
	webhook: 2160
}, {
	month: "March",
	api: 1960,
	webhook: 1880
}, {
	month: "April",
	api: 2780,
	webhook: 2540
}, {
	month: "May",
	api: 2100,
	webhook: 1920
}, {
	month: "June",
	api: 3120,
	webhook: 2880
}, {
	month: "July",
	api: 2540,
	webhook: 2320
}, {
	month: "August",
	api: 3480,
	webhook: 3160
}, {
	month: "September",
	api: 2860,
	webhook: 2580
}, {
	month: "October",
	api: 2420,
	webhook: 2140
}, {
	month: "November",
	api: 3240,
	webhook: 2960
}, {
	month: "December",
	api: 2680,
	webhook: 2440
}];
const chartConfig = {
	api: {
		label: "API Calls",
		color: "var(--chart-1)"
	},
	webhook: {
		label: "Webhooks",
		color: "var(--chart-3)"
	}
};
function CrosshatchPattern({
	config
}) {
	const entries = Object.entries(config).filter(([, v]) => v.color);
	return [entries.map(([key, {
		color
	}]) => el("pattern", {
		id: `chart18-crosshatch-${key}`,
		x: "0",
		y: "0",
		width: "8",
		height: "8",
		patternUnits: "userSpaceOnUse"
	}, el("path", {
		d: "M0,8 L8,0",
		stroke: color,
		strokeWidth: "0.8",
		opacity: "0.4"
	}), el("path", {
		d: "M0,0 L8,8",
		stroke: color,
		strokeWidth: "0.8",
		opacity: "0.2"
	})))];
}
export default function Pattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Request Volume", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+12.8%")), CardDescription("API and webhook traffic over 12 months")), CardContent(ChartContainer({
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
	}, CartesianGrid({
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
	}), el("defs", {}, CrosshatchPattern({
		config: chartConfig
	})), Area({
		dataKey: "webhook",
		type: "natural",
		fill: "url(#chart18-crosshatch-webhook)",
		fillOpacity: 0.5,
		stroke: "var(--color-webhook)",
		stackId: "a",
		strokeWidth: 1
	}), Area({
		dataKey: "api",
		type: "natural",
		fill: "url(#chart18-crosshatch-api)",
		fillOpacity: 0.5,
		stroke: "var(--color-api)",
		stackId: "a",
		strokeWidth: 1
	})))));
}
