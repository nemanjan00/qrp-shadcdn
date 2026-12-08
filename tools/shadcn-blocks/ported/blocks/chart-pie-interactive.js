// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block chart-pie-interactive: chart-pie-interactive/chart-pie-interactive.tsx.
// Finished by hand: activeIndex is a getter (React's useMemo) so the pie's
// shape and centre label follow the selected month. SelectContent spells out
// shadcn's default position (item-aligned; qrp-shadcdn's default is popper).
import { el, state } from "@nemanjan00/qrp";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, ChartContainer, ChartLabel as Label, ChartStyle, ChartTooltip, ChartTooltipContent, Pie, PieChart, Sector, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@nemanjan00/qrp-shadcdn";
export const description = "An interactive pie chart";
const desktopData = [{
	month: "january",
	desktop: 186,
	fill: "var(--color-january)"
}, {
	month: "february",
	desktop: 305,
	fill: "var(--color-february)"
}, {
	month: "march",
	desktop: 237,
	fill: "var(--color-march)"
}, {
	month: "april",
	desktop: 173,
	fill: "var(--color-april)"
}, {
	month: "may",
	desktop: 209,
	fill: "var(--color-may)"
}];
const chartConfig = {
	visitors: {
		label: "Visitors"
	},
	desktop: {
		label: "Desktop"
	},
	mobile: {
		label: "Mobile"
	},
	january: {
		label: "January",
		color: "var(--chart-1)"
	},
	february: {
		label: "February",
		color: "var(--chart-2)"
	},
	march: {
		label: "March",
		color: "var(--chart-3)"
	},
	april: {
		label: "April",
		color: "var(--chart-4)"
	},
	may: {
		label: "May",
		color: "var(--chart-5)"
	}
};
export default function ChartPieInteractive() {
	const id = "pie-interactive";
	const s = state({
		activeMonth: desktopData[0].month
	});
	const activeIndex = () => desktopData.findIndex(item => item.month === s.activeMonth);
	const months = desktopData.map(item => item.month);
	const renderPieShape = ({
		index,
		outerRadius = 0,
		...props
	}) => {
		if (index === activeIndex()) {
			return el("g", {}, Sector({
				...props,
				outerRadius: outerRadius + 10
			}), Sector({
				...props,
				outerRadius: outerRadius + 25,
				innerRadius: outerRadius + 12
			}));
		}
		return Sector({
			...props,
			outerRadius: outerRadius
		});
	};
	return Card({
		"data-chart": id,
		class: "flex flex-col"
	}, ChartStyle({
		id: id,
		config: chartConfig
	}), CardHeader({
		class: "flex-row items-start space-y-0 pb-0"
	}, el("div", {
		class: "grid gap-1"
	}, CardTitle("Pie Chart - Interactive"), CardDescription("January - June 2024")), Select({
		value: () => s.activeMonth,
		onValueChange: value => {
			s.activeMonth = value;
		}
	}, SelectTrigger({
		class: "ml-auto h-7 w-[130px] rounded-lg pl-2.5",
		"aria-label": "Select a value"
	}, SelectValue({
		placeholder: "Select month"
	})), SelectContent({
		position: "item-aligned",
		align: "end",
		class: "rounded-xl"
	}, months.map(key => {
		const config = chartConfig[key];
		if (!config) {
			return null;
		}
		return SelectItem({
			value: key,
			class: "rounded-lg [&_span]:flex"
		}, el("div", {
			class: "flex items-center gap-2 text-xs"
		}, el("span", {
			class: "flex h-3 w-3 shrink-0 rounded-xs",
			style: {
				backgroundColor: `var(--color-${key})`
			}
		}), config?.label));
	})))), CardContent({
		class: "flex flex-1 justify-center pb-0"
	}, ChartContainer({
		id: id,
		config: chartConfig,
		class: "mx-auto aspect-square w-full max-w-[300px]"
	}, PieChart({ accessibilityLayer: true }, ChartTooltip({
		cursor: false,
		content: ChartTooltipContent({
			hideLabel: true
		})
	}), Pie({
		data: desktopData,
		dataKey: "desktop",
		nameKey: "month",
		innerRadius: 60,
		strokeWidth: 5,
		shape: renderPieShape
	}, Label({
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
					class: "fill-foreground text-3xl font-bold"
				}, () => desktopData[activeIndex()].desktop.toLocaleString()), el("tspan", {
					x: viewBox.cx,
					y: (viewBox.cy || 0) + 24,
					class: "fill-muted-foreground"
				}, "Visitors"));
			}
		}
	}))))));
}