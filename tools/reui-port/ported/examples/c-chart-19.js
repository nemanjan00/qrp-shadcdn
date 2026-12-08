// Ported from ReUI's c-chart-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Cell, ChartContainer, ChartLabel, ChartTooltip, ChartTooltipContent, Pie, PieChart } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	source: "direct",
	visits: 4200,
	fill: "var(--color-direct)"
}, {
	source: "search",
	visits: 3600,
	fill: "var(--color-search)"
}, {
	source: "social",
	visits: 2800,
	fill: "var(--color-social)"
}, {
	source: "email",
	visits: 1900,
	fill: "var(--color-email)"
}, {
	source: "referral",
	visits: 1400,
	fill: "var(--color-referral)"
}];
const total = chartData.reduce((s, d) => s + d.visits, 0);
const chartConfig = {
	visits: {
		label: "Visits"
	},
	direct: {
		label: "Direct",
		color: "var(--chart-1)"
	},
	search: {
		label: "Search",
		color: "var(--chart-2)"
	},
	social: {
		label: "Social",
		color: "var(--chart-3)"
	},
	email: {
		label: "Email",
		color: "var(--chart-4)"
	},
	referral: {
		label: "Referral",
		color: "var(--chart-5)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader({
		class: "items-center pb-0"
	}, CardTitle("Traffic Sources"), CardDescription("Where your visitors come from")), CardContent({
		class: "flex-1 pb-0"
	}, ChartContainer({
		config: chartConfig,
		class: "mx-auto aspect-square max-h-[280px]"
	}, PieChart({
		accessibilityLayer: true
	}, el("defs", {}, el("filter", {
		id: "chart19-3d",
		x: "-20%",
		y: "-20%",
		width: "140%",
		height: "140%"
	}, el("feDropShadow", {
		dx: "0",
		dy: "8",
		stdDeviation: "5",
		"flood-opacity": "0.2"
	})), el("linearGradient", {
		id: "gradient-direct",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": 1
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-1)",
		"stop-opacity": 0.8
	})), el("linearGradient", {
		id: "gradient-search",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-2)",
		"stop-opacity": 1
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-2)",
		"stop-opacity": 0.8
	})), el("linearGradient", {
		id: "gradient-social",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-3)",
		"stop-opacity": 1
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-3)",
		"stop-opacity": 0.8
	})), el("linearGradient", {
		id: "gradient-email",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-4)",
		"stop-opacity": 1
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-4)",
		"stop-opacity": 0.8
	})), el("linearGradient", {
		id: "gradient-referral",
		x1: "0",
		y1: "0",
		x2: "0",
		y2: "1"
	}, el("stop", {
		offset: "0%",
		"stop-color": "var(--chart-5)",
		"stop-opacity": 1
	}), el("stop", {
		offset: "100%",
		"stop-color": "var(--chart-5)",
		"stop-opacity": 0.8
	}))), ChartTooltip({
		content: ChartTooltipContent({
			class: "min-w-40 gap-2.5",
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
	}), Pie({
		data: chartData,
		dataKey: "visits",
		nameKey: "source",
		innerRadius: 65,
		outerRadius: 95,
		cornerRadius: 8,
		paddingAngle: 4,
		stroke: "var(--background)",
		strokeWidth: 4,
		style: {
			filter: "url(#chart19-3d)"
		}
	}, chartData.map((entry) => Cell({
		fill: `url(#gradient-${entry.source})`
	})), ChartLabel({
		content: ({
			viewBox
		}) => {
			if (viewBox && "cx" in viewBox && "cy" in viewBox) {
				return el("text", {
					x: viewBox.cx,
					y: viewBox.cy,
					"text-anchor": "middle",
					"dominant-baseline": "middle"
				}, el("tspan", {
					x: viewBox.cx,
					y: viewBox.cy,
					class: "fill-foreground text-3xl font-bold tabular-nums"
				}, (total / 1000).toFixed(1), "k"), el("tspan", {
					x: viewBox.cx,
					y: (viewBox.cy || 0) + 22,
					class: "fill-muted-foreground text-xs"
				}, "Total Visits"));
			}
		}
	}))))));
}
