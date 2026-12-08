// Ported from ReUI's c-calendar-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent } from "@nemanjan00/qrp-shadcdn";
import { endOfMonth, endOfYear, startOfMonth, startOfYear, subDays, subMonths, subYears } from "date-fns";
export default function Pattern() {
	const today = new Date();
	const yesterday = {
		from: subDays(today, 1),
		to: subDays(today, 1)
	};
	const last7Days = {
		from: subDays(today, 6),
		to: today
	};
	const last30Days = {
		from: subDays(today, 29),
		to: today
	};
	const monthToDate = {
		from: startOfMonth(today),
		to: today
	};
	const lastMonth = {
		from: startOfMonth(subMonths(today, 1)),
		to: endOfMonth(subMonths(today, 1))
	};
	const yearToDate = {
		from: startOfYear(today),
		to: today
	};
	const lastYear = {
		from: startOfYear(subYears(today, 1)),
		to: endOfYear(subYears(today, 1))
	};
	const s = state({
		month: today,
		date: last7Days
	});
	return Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, el("div", {
		class: "flex max-sm:flex-col"
	}, el("div", {
		class: "relative py-4 max-sm:order-1 max-sm:border-t sm:w-32"
	}, el("div", {
		class: "h-full sm:border-e"
	}, el("div", {
		class: "flex flex-col px-2"
	}, Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = {
				from: today,
				to: today
			};
			s.month = today;
		},
		size: "sm",
		variant: "ghost"
	}, "Today"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = yesterday;
			s.month = yesterday.to;
		},
		size: "sm",
		variant: "ghost"
	}, "Yesterday"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = last7Days;
			s.month = last7Days.to;
		},
		size: "sm",
		variant: "ghost"
	}, "Last 7 days"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = last30Days;
			s.month = last30Days.to;
		},
		size: "sm",
		variant: "ghost"
	}, "Last 30 days"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = monthToDate;
			s.month = monthToDate.to;
		},
		size: "sm",
		variant: "ghost"
	}, "Month to date"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = lastMonth;
			s.month = lastMonth.to;
		},
		size: "sm",
		variant: "ghost"
	}, "Last month"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = yearToDate;
			s.month = yearToDate.to;
		},
		size: "sm",
		variant: "ghost"
	}, "Year to date"), Button({
		class: "w-full justify-start",
		onclick: () => {
			s.date = lastYear;
			s.month = lastYear.to;
		},
		size: "sm",
		variant: "ghost"
	}, "Last year")))), Calendar({
		disabled: [{
			after: today
		}],
		mode: "range",
		month: () => s.month,
		onMonthChange: value => {
			s.month = value;
		},
		onSelect: newDate => {
			if (newDate) {
				s.date = newDate;
			}
		},
		selected: () => s.date
	}))));
}
