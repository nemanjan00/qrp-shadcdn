// Ported from ReUI's c-chart-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Area, AreaChart, Card, CardContent, CardDescription, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	week: "W1",
	signups: 64
}, {
	week: "W2",
	signups: 78
}, {
	week: "W3",
	signups: 52
}, {
	week: "W4",
	signups: 92
}, {
	week: "W5",
	signups: 85
}, {
	week: "W6",
	signups: 110
}, {
	week: "W7",
	signups: 98
}, {
	week: "W8",
	signups: 125
}];
const chartConfig = {
	signups: {
		label: "Signups",
		color: "var(--chart-3)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle("New Signups", Badge({
		variant: "success-light",
		class: "ml-2"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), "+144%")), CardDescription("Weekly user registration trends")), CardContent(ChartContainer({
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
	}, el("defs", {}, el("linearGradient", {
		id: "chart16-fill",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "5%",
		"stop-color": "var(--color-signups)",
		"stop-opacity": 0.35
	}), el("stop", {
		offset: "95%",
		"stop-color": "var(--color-signups)",
		"stop-opacity": 0
	})), el("filter", {
		id: "chart16-dot-glow",
		x: "-50%",
		y: "-50%",
		width: "200%",
		height: "200%"
	}, el("feGaussianBlur", {
		stdDeviation: "3",
		result: "blur"
	}), el("feComposite", {
		in: "SourceGraphic",
		in2: "blur",
		operator: "over"
	})), el("filter", {
		id: "chart16-line-glow",
		x: "-10%",
		y: "-20%",
		width: "120%",
		height: "140%"
	}, el("feGaussianBlur", {
		stdDeviation: "8",
		result: "blur"
	}), el("feComposite", {
		in: "SourceGraphic",
		in2: "blur",
		operator: "over"
	}))), CartesianGrid({
		vertical: false,
		strokeDasharray: "3 3"
	}), XAxis({
		dataKey: "week",
		tickLine: false,
		axisLine: false,
		tickMargin: 8
	}), ChartTooltip({
		cursor: false,
		content: ChartTooltipContent({
			indicator: "dot",
			class: "min-w-36 gap-2.5",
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
		dataKey: "signups",
		type: "natural",
		fill: "url(#chart16-fill)",
		stroke: "var(--color-signups)",
		strokeWidth: 2,
		filter: "url(#chart16-line-glow)",
		dot: {
			r: 4,
			fill: "var(--color-signups)",
			strokeWidth: 2,
			stroke: "var(--background)",
			filter: "url(#chart16-dot-glow)"
		},
		activeDot: {
			r: 6,
			strokeWidth: 3,
			stroke: "var(--background)"
		}
	})))));
}
