// Ported from ReUI's c-chart-24 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	metric: "Speed",
	value: 88
}, {
	metric: "Reliability",
	value: 94
}, {
	metric: "Scalability",
	value: 72
}, {
	metric: "Cost",
	value: 68
}, {
	metric: "Security",
	value: 82
}, {
	metric: "DX",
	value: 78
}];
const chartConfig = {
	value: {
		label: "Score",
		color: "var(--chart-2)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader({
		class: "items-center pb-0"
	}, CardTitle("Infrastructure Score"), CardDescription("Platform performance metrics")), CardContent({
		class: "flex-1 pb-0"
	}, ChartContainer({
		config: chartConfig,
		class: "mx-auto aspect-square max-h-[280px]"
	}, RadarChart({
		accessibilityLayer: true,
		data: chartData
	}, el("defs", {}, el("linearGradient", {
		id: "chart25-fill",
		x1: "0",
		y1: "0",
		x2: "1",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--color-value)",
		"stop-opacity": 0.45
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--color-value)",
		"stop-opacity": 0.1
	})), el("filter", {
		id: "chart25-glow",
		x: "-15%",
		y: "-15%",
		width: "130%",
		height: "130%"
	}, el("feGaussianBlur", {
		stdDeviation: "5",
		result: "blur"
	}), el("feComposite", {
		in: "SourceGraphic",
		in2: "blur",
		operator: "over"
	}))), ChartTooltip({
		content: ChartTooltipContent()
	}), PolarAngleAxis({
		dataKey: "metric",
		tick: {
			fontSize: 11
		}
	}), PolarGrid({
		strokeDasharray: "3 3"
	}), PolarRadiusAxis({
		angle: 90,
		domain: [0, 100],
		tick: false,
		axisLine: false
	}), Radar({
		dataKey: "value",
		fill: "url(#chart25-fill)",
		stroke: "var(--color-value)",
		strokeWidth: 2.5,
		filter: "url(#chart25-glow)",
		dot: {
			r: 4,
			fill: "var(--background)",
			strokeWidth: 2.5,
			stroke: "var(--color-value)"
		}
	})))));
}
