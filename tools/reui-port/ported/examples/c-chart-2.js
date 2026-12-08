// Ported from ReUI's c-chart-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "January",
	desktop: 120,
	mobile: 80
}, {
	month: "February",
	desktop: 250,
	mobile: 200
}, {
	month: "March",
	desktop: 230,
	mobile: 120
}, {
	month: "April",
	desktop: 70,
	mobile: 190
}, {
	month: "May",
	desktop: 209,
	mobile: 130
}, {
	month: "June",
	desktop: 210,
	mobile: 140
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
export default function ChartBar() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Market Share", Badge({
		variant: "warning-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+12%")), CardDescription("Departmental performance comparison")), CardContent(ChartContainer({
		config: chartConfig
	}, BarChart({
		accessibilityLayer: true,
		data: chartData
	}, CartesianGrid({
		vertical: false
	}), XAxis({
		dataKey: "month",
		tickLine: false,
		tickMargin: 10,
		axisLine: false,
		tickFormatter: value => value.slice(0, 3)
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
		radius: 4
	}), Bar({
		dataKey: "mobile",
		fill: "var(--color-mobile)",
		radius: 4
	})))));
}
