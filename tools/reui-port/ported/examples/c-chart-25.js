// Ported from ReUI's c-chart-25 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, PolarAngleAxis, RadialBar, RadialBarChart } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	name: "mobile",
	score: 58,
	fill: "url(#chart28-mobile)"
}, {
	name: "desktop",
	score: 76,
	fill: "url(#chart28-desktop)"
}, {
	name: "api",
	score: 92,
	fill: "url(#chart28-api)"
}];
const chartConfig = {
	score: {
		label: "Score"
	},
	mobile: {
		label: "Mobile",
		color: "var(--chart-4)"
	},
	desktop: {
		label: "Desktop",
		color: "var(--chart-2)"
	},
	api: {
		label: "API",
		color: "var(--chart-1)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader({
		class: "items-center pb-0"
	}, CardTitle("Lighthouse Scores"), CardDescription("Performance audit by platform")), CardContent({
		class: "flex-1 pb-0"
	}, ChartContainer({
		config: chartConfig,
		class: "mx-auto aspect-square max-h-[300px]"
	}, RadialBarChart({
		data: chartData,
		innerRadius: 35,
		outerRadius: 110,
		barSize: 22
	}, el("defs", {}, ["mobile", "desktop", "api"].map(key => el("linearGradient", {
		id: `chart28-${key}`,
		x1: "0",
		y1: "0",
		x2: "1",
		y2: "0"
	}, el("stop", {
		offset: "0%",
		"stop-color": `var(--color-${key})`,
		"stop-opacity": 0.5
	}), el("stop", {
		offset: "100%",
		"stop-color": `var(--color-${key})`,
		"stop-opacity": 1
	}))), el("filter", {
		id: "chart28-glow",
		x: "-15%",
		y: "-15%",
		width: "130%",
		height: "130%"
	}, el("feGaussianBlur", {
		stdDeviation: "3",
		result: "blur"
	}), el("feComposite", {
		in: "SourceGraphic",
		in2: "blur",
		operator: "over"
	}))), ChartTooltip({
		content: ChartTooltipContent({
			class: "min-w-40 gap-2.5",
			nameKey: "name",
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
			}, Number(value), "/100"))
		})
	}), PolarAngleAxis({
		type: "number",
		domain: [0, 100],
		angleAxisId: 0,
		tick: false
	}), RadialBar({
		dataKey: "score",
		background: true,
		cornerRadius: 10,
		filter: "url(#chart28-glow)",
		label: {
			position: "insideStart",
			fill: "#fff",
			fontSize: 11,
			fontWeight: 600
		}
	}), ChartLegend({
		content: ChartLegendContent({
			nameKey: "name"
		}),
		class: "-translate-y-2"
	})))));
}
