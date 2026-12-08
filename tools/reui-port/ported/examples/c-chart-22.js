// Ported from ReUI's c-chart-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartLabel, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, Pie, PieChart, Sector } from "@nemanjan00/qrp-shadcdn";
const chartData = [{
	plan: "free",
	users: 12800,
	fill: "var(--color-free)"
}, {
	plan: "starter",
	users: 5400,
	fill: "var(--color-starter)"
}, {
	plan: "pro",
	users: 3600,
	fill: "var(--color-pro)"
}, {
	plan: "enterprise",
	users: 1200,
	fill: "var(--color-enterprise)"
}];
const totalUsers = chartData.reduce((sum, d) => sum + d.users, 0);
const paidUsers = totalUsers - chartData[0].users;
const conversionRate = (paidUsers / totalUsers * 100).toFixed(1);
const chartConfig = {
	users: {
		label: "Users"
	},
	free: {
		label: "Free",
		color: "var(--chart-5)"
	},
	starter: {
		label: "Starter",
		color: "var(--chart-3)"
	},
	pro: {
		label: "Pro",
		color: "var(--chart-2)"
	},
	enterprise: {
		label: "Enterprise",
		color: "var(--chart-1)"
	}
};
export default function Pattern() {
	return Card({
		class: "w-full max-w-xs"
	}, CardHeader({
		class: "items-center pb-0"
	}, CardTitle("Conversion Funnel"), CardDescription(conversionRate, "% of users are on paid plans")), CardContent({
		class: "flex-1 pb-0"
	}, ChartContainer({
		config: chartConfig,
		class: "mx-auto aspect-square max-h-[300px]"
	}, PieChart({
		accessibilityLayer: true
	}, ChartTooltip({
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
	}), ChartLegend({
		content: ChartLegendContent({
			nameKey: "plan"
		}),
		class: "-translate-y-2"
	}), Pie({
		data: chartData,
		dataKey: "users",
		nameKey: "plan",
		innerRadius: 55,
		cornerRadius: 5,
		paddingAngle: 3,
		stroke: "var(--background)",
		strokeWidth: 3,
		activeShape: ({
			outerRadius = 0,
			...props
		}) => Sector({
			...props,
			outerRadius: outerRadius + 10
		})
	}, ChartLabel({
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
					class: "fill-foreground text-2xl font-bold tabular-nums"
				}, paidUsers.toLocaleString()), el("tspan", {
					x: viewBox.cx,
					y: (viewBox.cy || 0) + 20,
					class: "fill-muted-foreground text-xs"
				}, "Paid Users"));
			}
		}
	}))))));
}
