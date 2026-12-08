// Ported from ReUI's c-chart-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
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
	desktop: 600
}, {
	month: "Mar",
	desktop: 500
}, {
	month: "Apr",
	desktop: 600
}, {
	month: "May",
	desktop: 400
}, {
	month: "Jun",
	desktop: 780
}, {
	month: "Jul",
	desktop: 390
}, {
	month: "Aug",
	desktop: 920
}, {
	month: "Sep",
	desktop: 640
}, {
	month: "Oct",
	desktop: 530
}, {
	month: "Nov",
	desktop: 800
}, {
	month: "Dec",
	desktop: 270
}];
const chartConfig = {
	desktop: {
		label: "Desktop",
		color: "var(--chart-1)"
	}
};
const CustomDuotoneBar = props => {
	const {
		fill,
		x,
		y,
		width,
		height,
		dataKey
	} = props;
	return [el("rect", {
		rx: 4,
		x: x,
		y: y,
		width: width,
		height: height,
		stroke: "none",
		fill: `url(#duotone-bar-pattern-${dataKey})`
	}), el("defs", {}, el("linearGradient", {
		id: `duotone-bar-pattern-${dataKey}`,
		x1: "0",
		y1: "0",
		x2: "1",
		y2: "0"
	}, el("stop", {
		offset: "50%",
		"stop-color": fill,
		"stop-opacity": 0.4
	}), el("stop", {
		offset: "50%",
		"stop-color": fill
	})))];
};
export default function ChartDuotone() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Operational Efficiency", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+12.5%")), CardDescription("Supply chain performance metrics")), CardContent(ChartContainer({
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
		shape: CustomDuotoneBar,
		radius: 4
	})))));
}
