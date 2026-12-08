// Ported from ReUI's c-chart-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// motion/react's spring on the bar width becomes a CSS transition of the
// rect's geometry; the value label simply appears.
import { el, state, when } from "@nemanjan00/qrp";
import { Bar, BarChart, Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartTooltip, ChartTooltipContent, cn, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { TrendingUp as LucideTrendingUp } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const COLLAPSED_WIDTH = 6;

/**
 * A bar that widens while hovered and shows its value above it.
 *
 * @param {object} s the example's state (`activeIndex`)
 * @returns {Function} a Bar `shape`
 */
const customBar = (s) => (bar) => {
	const isActive = () => bar.index === s.activeIndex;
	// The collapsed bar sits centered in the slot; the active one fills it.
	const barX = () => (isActive() ? bar.x : bar.x + (bar.width - COLLAPSED_WIDTH) / 2);

	return el("g", {
		onmouseenter: () => {
			s.activeIndex = bar.index;
		}
	}, el("rect", {
		style: () => `will-change: transform, width; transition: x ${isActive() ? 0.5 : 1}s, width ${isActive() ? 0.5 : 1}s; x: ${barX()}px; width: ${isActive() ? bar.width : COLLAPSED_WIDTH}px;`,
		x: barX,
		y: bar.y,
		width: () => (isActive() ? bar.width : COLLAPSED_WIDTH),
		height: bar.height,
		fill: bar.fill,
		rx: "3"
	}), when(isActive, () => el("text", {
		class: "font-mono",
		x: bar.x + bar.width / 2,
		y: bar.y - 5,
		"text-anchor": "middle",
		fill: bar.fill
	}, String(bar.value))));
};
const chartData = [{
	month: "January",
	desktop: 289
}, {
	month: "February",
	desktop: 345
}, {
	month: "March",
	desktop: 412
}, {
	month: "April",
	desktop: 478
}, {
	month: "May",
	desktop: 534
}, {
	month: "June",
	desktop: 456
}, {
	month: "July",
	desktop: 523
}, {
	month: "August",
	desktop: 589
}, {
	month: "September",
	desktop: 467
}, {
	month: "October",
	desktop: 398
}, {
	month: "November",
	desktop: 356
}, {
	month: "December",
	desktop: 423
}];
const chartConfig = {
	desktop: {
		label: "Desktop",
		color: "var(--chart-4)"
	}
};
export default function Pattern() {
	const s = state({
		activeIndex: undefined
	});
	const activeData = () => (s.activeIndex === undefined ? null : chartData[s.activeIndex]);
	return Card({
		class: "w-full max-w-md"
	}, CardHeader(CardTitle({
		class: "flex items-center gap-2"
	}, "Conversion Rates", el("span", {
		class: cn("ml-auto font-mono text-xl tracking-tighter")
	}, "$", () => (activeData() ? activeData().desktop : "123")), Badge({
		variant: "success-light"
	}, lucideIcon("trending-up", LucideTrendingUp, {
		"aria-hidden": "true"
	}), el("span", {}, "5.2%"))), CardDescription("Real-time funnel conversion tracking")), CardContent(ChartContainer({
		config: chartConfig
	}, BarChart({
		accessibilityLayer: true,
		data: chartData,
		onmouseleave: () => {
			s.activeIndex = undefined;
		},
		margin: {
			top: 20,
			right: 12,
			bottom: 12,
			left: 12
		}
	}, XAxis({
		dataKey: "month",
		tickLine: false,
		tickMargin: 10,
		axisLine: false,
		tickFormatter: value => value.slice(0, 3)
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
		shape: customBar(s)
	})))));
}
