// Ported from ReUI's c-chart-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis, YAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingDown as LucideTrendingDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "Jan",
	desktop: 342,
	mobile: 245
}, {
	month: "Feb",
	desktop: 876,
	mobile: 654
}, {
	month: "Mar",
	desktop: 512,
	mobile: 389
}, {
	month: "Apr",
	desktop: 629,
	mobile: 521
}, {
	month: "May",
	desktop: 458,
	mobile: 367
}, {
	month: "Jun",
	desktop: 781,
	mobile: 598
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
export default function ChartVerticalBars() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Inventory Levels", Badge({
		variant: "destructive-light",
		class: "ml-2"
	}, lucideIcon("trending-down", LucideTrendingDown, {
		"aria-hidden": "true"
	}), "-3.2%")), CardDescription("Stock availability across warehouses")), CardContent(ChartContainer({
		config: chartConfig
	}, BarChart({
		accessibilityLayer: true,
		data: chartData,
		layout: "vertical",
		margin: {
			left: -10,
			right: 20
		},
		barCategoryGap: "30%"
	}, YAxis({
		type: "category",
		dataKey: "month",
		tickLine: false,
		tickMargin: 10,
		axisLine: false
	}), XAxis({
		type: "number",
		tickLine: false,
		tickMargin: 10,
		axisLine: false,
		hide: true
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
		radius: 2
	}), Bar({
		dataKey: "mobile",
		fill: "var(--color-mobile)",
		radius: 2
	})))));
}
