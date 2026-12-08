// Ported from ReUI's c-calendar-26 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, Popover, PopoverContent, PopoverTrigger, ScrollArea, cn, uid } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar, ChevronDown } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { eachMonthOfInterval, eachYearOfInterval, endOfYear, format, isAfter, isBefore, startOfYear } from "date-fns";

/** Brings the active year/month button into view once the overlay is drawn. */
const revealActive = (node) => {
	requestAnimationFrame(() => {
		const active = node.querySelector("[data-active='true']");

		if(active) {
			active.scrollIntoView({ block: "center" });
		}
	});

	return node;
};

/** The month grid with a year → month picker laid over it while `s.isYearView`. */
function MonthGrid({ className, children, s, years, onMonthSelect, startDate, endDate }) {
	const yearButtons = () => el("div", {
		class: "grid grid-cols-4 gap-2"
	}, years.map((year) => {
		const y = year.getFullYear();
		const isCurrent = y === s.month.getFullYear();

		return Button({
			variant: isCurrent ? "default" : "outline",
			size: "sm",
			class: "h-8",
			"data-active": String(isCurrent),
			onclick: () => {
				s.selectedYear = y;
			}
		}, y);
	}));

	const monthButtons = (selectedYear) => el("div", {
		class: "flex flex-col gap-2"
	}, el("div", {
		class: "flex items-center gap-2"
	}, Button({
		variant: "ghost",
		size: "sm",
		class: "px-2",
		onclick: () => {
			s.selectedYear = null;
		}
	}, lucideIcon("chevron-down", ChevronDown, {
		class: "mr-1 size-4 rotate-90"
	}), selectedYear)), el("div", {
		class: "grid grid-cols-3 gap-2"
	}, eachMonthOfInterval({
		start: startOfYear(new Date(selectedYear, 0)),
		end: endOfYear(new Date(selectedYear, 0))
	}).map((month) => {
		const isCurrent = month.getMonth() === s.month.getMonth() && selectedYear === s.month.getFullYear();
		const isDisabled = isBefore(month, startOfYear(startDate)) || isAfter(month, endOfYear(endDate));

		return Button({
			variant: isCurrent ? "default" : "outline",
			size: "sm",
			class: "h-8",
			"data-active": String(isCurrent),
			disabled: isDisabled,
			onclick: () => onMonthSelect(month)
		}, format(month, "MMM"));
	})));

	return el("div", {
		class: "relative"
	}, el("table", {
		class: className
	}, children), when(() => s.isYearView, () => el("div", {
		class: "bg-background absolute inset-0 z-20 -m-2"
	}, el("div", {
		class: "h-full"
	}, ScrollArea({
		class: "h-full"
	}, el("div", {
		class: "px-3 pt-1 pb-3"
	}, when(() => s.selectedYear, (year) => revealActive(monthButtons(year)), () => revealActive(yearButtons()))))))));
}

function CaptionLabel({ children, s }) {
	return Button({
		class: "data-[state=open]:text-muted-foreground/80 -ms-2 flex items-center gap-2 text-sm font-medium hover:bg-transparent [&[data-state=open]>svg]:rotate-180",
		"data-state": () => (s.isYearView ? "open" : "closed"),
		onclick: () => {
			s.isYearView = !s.isYearView;

			if(!s.isYearView) {
				s.selectedYear = null;
			}
		},
		size: "sm",
		variant: "ghost"
	}, children, lucideIcon("chevron-down", ChevronDown, {
		"aria-hidden": "true",
		class: "text-muted-foreground/80 shrink-0 transition-transform duration-200"
	}));
}

export default function Pattern() {
	const id = uid("pick-date");
	const today = new Date();
	const s = state({
		month: today,
		date: today,
		isYearView: false,
		selectedYear: null
	});
	const startDate = startOfYear(new Date(today.getFullYear() - 10, 0));
	const endDate = endOfYear(new Date(today.getFullYear() + 10, 11));
	const years = eachYearOfInterval({
		end: endOfYear(endDate),
		start: startOfYear(startDate)
	});

	// A one-item array: Radix's PopoverTrigger (no asChild) wraps the Button
	// in its own <button>, where a lone child would be adopted as the trigger.
	return Popover(PopoverTrigger([Button({
		class: "group/pick-date w-60 justify-between",
		id: id,
		variant: "outline"
	}, el("span", {
		class: () => cn("truncate", s.date && "text-muted-foreground")
	}, () => (s.date ? format(s.date, "LLL dd, y") : "Pick a date")), lucideIcon("calendar", LucideCalendar, {
		"aria-hidden": "true",
		class: "text-muted-foreground/80 group-hover:text-foreground shrink-0 transition-colors"
	}))]), PopoverContent({
		align: "start",
		class: "w-auto p-0"
	}, Card({
		class: "p-0"
	}, CardContent({
		class: "p-0"
	}, Calendar({
		classNames: {
			month_caption: "justify-start",
			nav: "flex items-center w-full absolute inset-x-0 justify-end pointer-events-none [&>button]:pointer-events-auto"
		},
		components: {
			// React remounts the caption button on every render (an inline component),
			// so the toggle drops its focus; rebuilding it per view does the same.
			CaptionLabel: (props) => () => (s.isYearView, CaptionLabel({ children: props.children, s })),
			MonthGrid: (props) => MonthGrid({
				className: props.class,
				children: props.children,
				s,
				years,
				startDate,
				endDate,
				onMonthSelect: (selectedMonth) => {
					s.month = selectedMonth;
					s.isYearView = false;
					s.selectedYear = null;
				}
			})
		},
		defaultMonth: new Date(),
		endMonth: endDate,
		mode: "single",
		month: () => s.month,
		onMonthChange: (value) => {
			s.month = value;
		},
		onSelect: (value) => {
			s.date = value;
		},
		selected: () => s.date,
		startMonth: startDate
	})))));
}
