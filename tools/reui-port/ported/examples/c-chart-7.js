// Ported from ReUI's c-chart-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "Jan",
	desktop: 120
}, {
	month: "Feb",
	desktop: 250
}, {
	month: "Mar",
	desktop: 200
}, {
	month: "Apr",
	desktop: 170
}, {
	month: "May",
	desktop: 209
}, {
	month: "Jun",
	desktop: 210
}, {
	month: "Jul",
	desktop: 150
}, {
	month: "Aug",
	desktop: 230
}, {
	month: "Sep",
	desktop: 180
}, {
	month: "Oct",
	desktop: 190
}, {
	month: "Nov",
	desktop: 200
}, {
	month: "Dec",
	desktop: 120
}];
const chartConfig = {
	desktop: {
		label: "Desktop",
		color: "var(--chart-3)"
	}
};
const CustomGradientBar = props => {
	const {
		fill,
		x,
		y,
		width,
		height,
		dataKey
	} = props;
	const barX = x;
	const barY = y;
	const barWidth = width;
	const barHeight = height;
	return [el("defs", {}, el("linearGradient", {
		id: `gradient-bar-pattern-${dataKey}`,
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": fill,
		"stop-opacity": 0.7
	}), el("stop", {
		offset: "50%",
		"stop-color": fill,
		"stop-opacity": 0.4
	}), el("stop", {
		offset: "100%",
		"stop-color": fill,
		"stop-opacity": 0.2
	}))), el("rect", {
		x: barX,
		y: barY,
		width: barWidth,
		height: barHeight,
		stroke: "none",
		fill: `url(#gradient-bar-pattern-${dataKey})`,
		rx: "6",
		ry: "6"
	})];
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Engagement Metrics", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+2.4%")), CardDescription("User interaction and click-through rates")), CardContent(ChartContainer({
		config: chartConfig
	}, BarChart({
		accessibilityLayer: true,
		data: chartData,
		margin: {
			top: 20,
			right: 12,
			bottom: 12,
			left: 12
		},
		barCategoryGap: "15%"
	}, XAxis({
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
		fill: "var(--color-desktop)",
		shape: CustomGradientBar
	})))));
}
