// Ported from shadcn/ui (https://ui.shadcn.com, MIT, Copyright (c) 2023 shadcn), block calendar-27: calendar-27/calendar-27.tsx.
import { el, state } from "@nemanjan00/qrp";
import { Bar, BarChart, Button, Calendar, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, CartesianGrid, ChartContainer, ChartTooltip, ChartTooltipContent, Popover, PopoverContent, PopoverTrigger, XAxis } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const chartData = [{
	date: "2025-06-01",
	visitors: 178
}, {
	date: "2025-06-02",
	visitors: 470
}, {
	date: "2025-06-03",
	visitors: 103
}, {
	date: "2025-06-04",
	visitors: 439
}, {
	date: "2025-06-05",
	visitors: 88
}, {
	date: "2025-06-06",
	visitors: 294
}, {
	date: "2025-06-07",
	visitors: 323
}, {
	date: "2025-06-08",
	visitors: 385
}, {
	date: "2025-06-09",
	visitors: 438
}, {
	date: "2025-06-10",
	visitors: 155
}, {
	date: "2025-06-11",
	visitors: 92
}, {
	date: "2025-06-12",
	visitors: 492
}, {
	date: "2025-06-13",
	visitors: 81
}, {
	date: "2025-06-14",
	visitors: 426
}, {
	date: "2025-06-15",
	visitors: 307
}, {
	date: "2025-06-16",
	visitors: 371
}, {
	date: "2025-06-17",
	visitors: 475
}, {
	date: "2025-06-18",
	visitors: 107
}, {
	date: "2025-06-19",
	visitors: 341
}, {
	date: "2025-06-20",
	visitors: 408
}, {
	date: "2025-06-21",
	visitors: 169
}, {
	date: "2025-06-22",
	visitors: 317
}, {
	date: "2025-06-23",
	visitors: 480
}, {
	date: "2025-06-24",
	visitors: 132
}, {
	date: "2025-06-25",
	visitors: 141
}, {
	date: "2025-06-26",
	visitors: 434
}, {
	date: "2025-06-27",
	visitors: 448
}, {
	date: "2025-06-28",
	visitors: 149
}, {
	date: "2025-06-29",
	visitors: 103
}, {
	date: "2025-06-30",
	visitors: 446
}];
const total = chartData.reduce((acc, curr) => acc + curr.visitors, 0);
const chartConfig = {
	visitors: {
		label: "Visitors",
		color: "hsl(var(--primary))"
	}
};
export default function Calendar27() {
	const s = state({
		range: {
			from: new Date(2025, 5, 5),
			to: new Date(2025, 5, 20)
		}
	});
	// React's useMemo: a thunk the chart reads, so it re-filters when the range changes.
	const filteredData = () => {
		if (!s.range?.from && !s.range?.to) {
			return chartData;
		}
		return chartData.filter(item => {
			const date = new Date(item.date);
			return date >= s.range.from && date <= s.range.to;
		});
	};
	return Card({
		class: "@container/card w-full max-w-xl"
	}, CardHeader({
		class: "@md/card:grid relative flex flex-col border-b"
	}, CardTitle("Web Analytics"), CardDescription("Showing total visitors for this month."), Popover(PopoverTrigger({
		asChild: true
	}, Button({
		variant: "outline",
		class: "absolute right-4 top-4"
	}, lucideIcon("calendar", LucideCalendar, {}), () => s.range?.from && s.range?.to ? `${s.range.from.toLocaleDateString()} - ${s.range.to.toLocaleDateString()}` : "June 2025")), PopoverContent({
		class: "w-auto overflow-hidden p-0",
		align: "end"
	}, Calendar({
		class: "w-full",
		mode: "range",
		defaultMonth: s.range?.from,
		selected: () => s.range,
		onSelect: value => {
			s.range = value;
		},
		disableNavigation: true,
		startMonth: s.range?.from,
		fixedWeeks: true,
		showOutsideDays: true,
		disabled: {
			after: new Date(2025, 5, 31)
		}
	})))), CardContent({
		class: "px-4"
	}, ChartContainer({
		config: chartConfig,
		class: "aspect-auto h-[250px] w-full"
	}, BarChart({
		accessibilityLayer: true,
		data: filteredData,
		margin: {
			left: 12,
			right: 12
		}
	}, CartesianGrid({
		vertical: false
	}), XAxis({
		dataKey: "date",
		tickLine: false,
		axisLine: false,
		tickMargin: 8,
		minTickGap: 20,
		tickFormatter: value => {
			const date = new Date(value);
			return date.toLocaleDateString("en-US", {
				day: "numeric"
			});
		}
	}), ChartTooltip({
		content: ChartTooltipContent({
			class: "w-[150px]",
			nameKey: "visitors",
			labelFormatter: value => {
				return new Date(value).toLocaleDateString("en-US", {
					month: "short",
					day: "numeric",
					year: "numeric"
				});
			}
		})
	}), Bar({
		dataKey: "visitors",
		fill: `var(--color-visitors)`,
		radius: 4
	})))), CardFooter({
		class: "border-t pt-6"
	}, el("div", {
		class: "text-sm"
	}, "You had", " ", el("span", {
		class: "font-semibold"
	}, total.toLocaleString()), " ", "visitors for the month of June.")));
}
