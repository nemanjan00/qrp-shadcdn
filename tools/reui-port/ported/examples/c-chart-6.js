// Ported from ReUI's c-chart-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	month: "Jan",
	desktop: 340
}, {
	month: "Feb",
	desktop: 600
}, {
	month: "Mar",
	desktop: 510
}, {
	month: "Apr",
	desktop: 620
}, {
	month: "May",
	desktop: 450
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
const True3DBar = props => {
	const {
		x,
		y,
		width,
		height
	} = props;
	const barX = x;
	const barY = y;
	const barWidth = width;
	const barHeight = height;

	// 3D perspective parameters
	const depth = Math.min(barWidth * 0.3, 15); // Maximum depth of 15px

	return el("g", {}, el("rect", {
		x: barX + depth,
		y: barY - depth,
		width: barWidth,
		height: barHeight,
		fill: "url(#bar-gradient-back)",
		rx: "3"
	}), el("polygon", {
		points: `${barX + barWidth + 3},${barY - 3} ${barX + barWidth + depth - 3},${barY - depth + 3} ${barX + barWidth + depth - 3},${barY + barHeight - depth - 3} ${barX + barWidth + 3},${barY + barHeight - 3}`,
		fill: "url(#bar-gradient-side)"
	}), el("polygon", {
		points: `${barX + 3},${barY - 3} ${barX + barWidth - 3},${barY - 3} ${barX + barWidth + depth - 3},${barY - depth + 3} ${barX + depth + 3},${barY - depth + 3}`,
		fill: "url(#bar-gradient-top)"
	}), el("rect", {
		x: barX,
		y: barY,
		width: barWidth,
		height: barHeight,
		fill: "url(#bar-gradient-front)",
		rx: "3"
	}));
};
export default function Chart3D() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("Regional Performance", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+15.7%")), CardDescription("Global sales distribution by region")), CardContent(ChartContainer({
		config: chartConfig
	}, BarChart({
		accessibilityLayer: true,
		data: chartData,
		margin: {
			top: 40,
			right: 40,
			bottom: 20,
			left: 20
		},
		barCategoryGap: "20%"
	}, el("defs", {}, el("linearGradient", {
		id: "bar-gradient-front",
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
		"stop-opacity": "0.7"
	})), el("linearGradient", {
		id: "bar-gradient-back",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.5"
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.3"
	})), el("linearGradient", {
		id: "bar-gradient-side",
		x1: "0",
		y1: "0",
		x2: "1",
		y2: "0"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.6"
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.4"
	})), el("linearGradient", {
		id: "bar-gradient-top",
		x1: "0",
		y1: "0",
		x2: "1",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.7"
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": "0.5"
	}))), XAxis({
		dataKey: "month",
		tickLine: false,
		axisLine: false,
		tickMargin: 12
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
				class: "bg-chart-1 h-2.5 w-2.5 shrink-0 rounded-xs"
			}), el("span", {
				class: "text-muted-foreground"
			}, chartConfig[name]?.label || name)), el("span", {
				class: "text-foreground font-semibold"
			}, Number(value).toLocaleString()))
		})
	}), Bar({
		dataKey: "desktop",
		fill: "url(#bar-gradient-front)",
		shape: True3DBar
	})))));
}
