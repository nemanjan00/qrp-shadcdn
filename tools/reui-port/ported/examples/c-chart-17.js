// Ported from ReUI's c-chart-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Area, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, ComposedChart, Line, XAxis } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	month: "January",
	forecast: 2600,
	forecastArea: 2600
}, {
	month: "February",
	forecast: 4200,
	forecastArea: 4200
}, {
	month: "March",
	forecast: 2400,
	forecastArea: 2400
}, {
	month: "April",
	forecast: 5000,
	forecastArea: 5000
}, {
	month: "May",
	forecast: 2800,
	forecastArea: 2800
}, {
	month: "June",
	forecast: 5800,
	forecastArea: 5800
}, {
	month: "July",
	forecast: 3200,
	forecastArea: 3200
}, {
	month: "August",
	forecast: 6200,
	forecastArea: 6200
}, {
	month: "September",
	forecast: 3800,
	forecastArea: 3800
}];
const chartConfig = {
	forecast: {
		label: "Forecast",
		color: "var(--chart-4)"
	},
	forecastArea: {
		label: "Forecast",
		color: "var(--chart-4)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Sales Forecast"), CardDescription("Projected sales performance with trends")), CardContent(ChartContainer({
		config: chartConfig
	}, ComposedChart({
		accessibilityLayer: true,
		data: chartData,
		margin: {
			top: 20,
			right: 0,
			bottom: 0,
			left: 0
		}
	}, el("defs", {}, el("pattern", {
		id: "chart17-forecast-stripe",
		patternUnits: "userSpaceOnUse",
		width: "6",
		height: "6"
	}, el("rect", {
		width: "6",
		height: "6",
		fill: "var(--color-forecast)",
		opacity: "0.04"
	}), el("path", {
		d: "M0,6 L6,0",
		stroke: "var(--color-forecast)",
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
				class: "rounded-xs h-2.5 w-2.5 shrink-0 bg-(--color-bg)",
				style: {
					"--color-bg": `var(--color-${name})`
				}
			}), el("span", {
				class: "text-muted-foreground"
			}, chartConfig[name]?.label || name)), el("span", {
				class: "text-foreground font-semibold tabular-nums"
			}, value != null ? `$${Number(value).toLocaleString()}` : "—"))
		})
	}), ChartLegend({
		content: ChartLegendContent()
	}), Area({
		dataKey: "forecastArea",
		type: "natural",
		fill: "url(#chart17-forecast-stripe)",
		stroke: "none",
		connectNulls: true,
		legendType: "none",
		tooltipType: "none"
	}), Line({
		dataKey: "forecast",
		type: "natural",
		stroke: "var(--color-forecast)",
		strokeWidth: 2.5,
		dot: false,
		connectNulls: true
	})))));
}
