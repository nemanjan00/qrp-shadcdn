// Ported from ReUI's c-chart-23 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, PolarAngleAxis, PolarGrid, Radar, RadarChart } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	skill: "Frontend",
	score: 92
}, {
	skill: "Backend",
	score: 78
}, {
	skill: "DevOps",
	score: 68
}, {
	skill: "Design",
	score: 74
}, {
	skill: "Testing",
	score: 85
}, {
	skill: "Security",
	score: 62
}];
const chartConfig = {
	score: {
		label: "Proficiency",
		color: "var(--chart-1)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader({
		class: "items-center pb-0"
	}, CardTitle("Skill Assessment"), CardDescription("Team proficiency across key areas")), CardContent({
		class: "flex-1 pb-0"
	}, ChartContainer({
		config: chartConfig,
		class: "mx-auto aspect-square max-h-[280px]"
	}, RadarChart({
		accessibilityLayer: true,
		data: chartData
	}, el("defs", {}, el("linearGradient", {
		id: "chart24-fill",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--color-score)",
		"stop-opacity": 0.5
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--color-score)",
		"stop-opacity": 0.08
	})), el("filter", {
		id: "chart24-glow",
		x: "-20%",
		y: "-20%",
		width: "140%",
		height: "140%"
	}, el("feGaussianBlur", {
		stdDeviation: "6",
		result: "blur"
	}), el("feComposite", {
		in: "SourceGraphic",
		in2: "blur",
		operator: "over"
	}))), ChartTooltip({
		content: ChartTooltipContent()
	}), PolarAngleAxis({
		dataKey: "skill",
		tick: {
			fontSize: 12
		}
	}), PolarGrid({
		strokeDasharray: "3 3"
	}), Radar({
		dataKey: "score",
		fill: "url(#chart24-fill)",
		stroke: "var(--color-score)",
		strokeWidth: 2,
		filter: "url(#chart24-glow)",
		dot: {
			r: 4,
			fill: "var(--color-score)",
			strokeWidth: 0
		}
	})))));
}
