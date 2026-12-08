/**
 * reui/date-selector.js — DateSelector: a date filter with an operator
 * ("is", "before", "after", "between") and a period (day, month, quarter,
 * half-year, year). Days pick from a two-month Calendar; the other periods
 * from a scrolling grid per year. The value:
 *
 *   { period, operator, startDate?, endDate?, year?, month?, quarter?,
 *     halfYear?, rangeStart?: { year, value }, rangeEnd?: { year, value } }
 *
 *   DateSelector({ value: [s, "due"], label: "Due date" })
 *   DateSelector({ defaultValue, onValueChange: (value) => save(value) })
 *
 * With `inputHint` the text field takes typed input ("2025", "Q4",
 * "05/10/2025"). `formatDateValue(value, i18n?, dayDateFormat?)` renders a
 * value as text. Needs the optional `date-fns` peer dependency.
 * Ported from ReUI (https://reui.io/docs/components/date-selector, MIT, Keenthemes).
 */

import { el, effect, state, untracked, batch, when } from "@nemanjan00/qrp";
import { addMonths, format, isBefore, isSameDay, isSameMonth, parse, subMonths } from "date-fns";
import { parseArgs, pick, cn, read, controllable } from "../utils/index.js";
import { Button } from "../components/button.js";
import { Calendar } from "../components/calendar.js";
import { Input } from "../components/input.js";
import { ScrollArea } from "../components/scroll-area.js";
import { Tabs, TabsList, TabsTrigger } from "../components/tabs.js";
import { useIsMobile } from "../components/use-mobile.js";
import { ChevronLeftIcon, ChevronRightIcon, CornerUpLeftIcon, CornerUpRightIcon, XIcon } from "../icons/index.js";

export const DEFAULT_DATE_SELECTOR_I18N = {
	selectDate: "Select date",
	apply: "Apply",
	cancel: "Cancel",
	clear: "Clear",
	today: "Today",
	filterTypes: {
		is: "is",
		before: "before",
		after: "after",
		between: "between"
	},
	periodTypes: {
		day: "Day",
		month: "Month",
		quarter: "Quarter",
		halfYear: "Half-year",
		year: "Year"
	},
	months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
	monthsShort: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
	quarters: ["Q1", "Q2", "Q3", "Q4"],
	halfYears: ["H1", "H2"],
	weekdays: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
	weekdaysShort: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"],
	placeholder: "Select date...",
	rangePlaceholder: "Select date range..."
};

const PERIODS = [
	{ value: "day", key: "day" },
	{ value: "month", key: "month" },
	{ value: "quarter", key: "quarter" },
	{ value: "half-year", key: "halfYear" },
	{ value: "year", key: "year" }
];

const VALUE_KEYS = ["period", "operator", "startDate", "endDate", "year", "month", "quarter", "halfYear", "rangeStart", "rangeEnd"];

const CLEAR_BUTTON = cn(
	"rounded-xs absolute end-2.5 top-1/2 size-4 -translate-y-1/2 cursor-pointer",
	"opacity-70 transition-opacity hover:opacity-100",
	"ring-offset-background focus:ring-ring focus:ring-2 focus:ring-offset-2 focus:outline-none"
);

/**
 * A value as text: "05/10/2025", "May 2025", "Q4 2025 - Q1 2026", "2025"…
 *
 * @param {object} value a DateSelector value
 * @param {object} [i18n] labels (DEFAULT_DATE_SELECTOR_I18N)
 * @param {string} [dayDateFormat] date-fns format for days (default "MM/dd/yyyy")
 * @returns {string}
 */
export const formatDateValue = (value, i18n = DEFAULT_DATE_SELECTOR_I18N, dayDateFormat = "MM/dd/yyyy") => {
	const { period, startDate, endDate, year, month, quarter, halfYear, rangeStart, rangeEnd } = value;
	const labelled = (labels, single) => {
		if(rangeStart && rangeEnd) {
			return `${labels[rangeStart.value]} ${rangeStart.year} - ${labels[rangeEnd.value]} ${rangeEnd.year}`;
		}

		if(year !== undefined && single !== undefined) {
			return `${labels[single]} ${year}`;
		}

		return "";
	};

	if(period === "day") {
		if(startDate && endDate) {
			return `${format(startDate, dayDateFormat)} - ${format(endDate, dayDateFormat)}`;
		}

		return startDate ? format(startDate, dayDateFormat) : "";
	}

	if(period === "month") {
		return labelled(i18n.monthsShort, month);
	}

	if(period === "quarter") {
		return labelled(i18n.quarters, quarter);
	}

	if(period === "half-year") {
		return labelled(i18n.halfYears, halfYear);
	}

	if(period === "year") {
		if(rangeStart && rangeEnd) {
			return `${rangeStart.year} - ${rangeEnd.year}`;
		}

		return year !== undefined ? `${year}` : "";
	}

	return "";
};

// Identity of a value for change detection (dates by time).
const valueKey = (value) => JSON.stringify(VALUE_KEYS.map((key) => {
	const part = value ? value[key] : undefined;

	return part instanceof Date ? part.getTime() : part;
}));

const freezeRange = (range) => (range ? Object.freeze({ year: range.year, value: range.value }) : undefined);

/**
 * The selection model behind DateSelector (ReUI's `useDateSelector`):
 * reactive state plus the actions the parts call.
 *
 * @param {object} [options]
 * @param {Function} [options.value] () => controlled value (or undefined)
 * @param {Function} [options.onValueChange] (value) => void — on mount and on every change
 * @param {Function} [options.onChange] ReUI's name for onValueChange (both are called)
 * @param {string} [options.defaultPeriodType] "day"
 * @param {string} [options.defaultFilterType] "is"
 * @param {string} [options.presetMode] a fixed operator
 * @param {boolean} [options.allowRange] "between" selects ranges (default true)
 * @param {number} [options.yearRange] years listed around `baseYear` (default 11)
 * @param {number} [options.baseYear] centre of the year list (default: this year)
 * @param {number} [options.minYear] with maxYear, an explicit year list
 * @param {number} [options.maxYear]
 * @param {string[]} [options.periodTypes] the periods offered
 * @returns {object} `{ state, years, currentValue, setPeriodType, setFilterType, clearSelection, handleDayClick, handlePeriodSelect, handleYearSelect, isInRange, isYearInRange }`
 */
export const createDateSelector = (options = {}) => {
	const allowRange = options.allowRange !== false;
	const defaultPeriodType = options.defaultPeriodType || "day";
	const defaultFilterType = options.defaultFilterType || "is";
	const presetMode = options.presetMode;
	const yearRange = options.yearRange === undefined ? 11 : options.yearRange;
	const periodTypes = options.periodTypes;
	const readValue = () => (typeof options.value === "function" ? options.value() : options.value);
	const validDefaultPeriodType = (() => {
		if(!periodTypes || periodTypes.length === 0 || periodTypes.includes(defaultPeriodType)) {
			return defaultPeriodType;
		}

		return periodTypes[0];
	})();
	const initial = untracked(readValue) || {};

	const s = state({
		periodType: initial.period || validDefaultPeriodType,
		filterType: presetMode !== undefined ? presetMode : (initial.operator || defaultFilterType),
		selectedDate: initial.startDate,
		selectedEndDate: initial.endDate,
		calendarMonth: initial.startDate || new Date(),
		selectedYear: initial.year,
		selectedMonth: initial.month,
		selectedQuarter: initial.quarter,
		selectedHalfYear: initial.halfYear,
		rangeStart: freezeRange(initial.rangeStart),
		rangeEnd: freezeRange(initial.rangeEnd),
		hoverDate: undefined
	});

	const years = () => {
		if(options.minYear !== undefined && options.maxYear !== undefined) {
			return Array.from({ length: options.maxYear - options.minYear + 1 }, (_, i) => options.minYear + i);
		}

		const base = options.baseYear !== undefined ? options.baseYear : new Date().getFullYear();

		return Array.from({ length: yearRange }, (_, i) => base - Math.floor(yearRange / 2) + i);
	};

	const currentValue = () => ({
		period: s.periodType,
		operator: presetMode !== undefined ? presetMode : s.filterType,
		startDate: s.selectedDate,
		endDate: s.selectedEndDate,
		year: s.selectedYear,
		month: s.selectedMonth,
		quarter: s.selectedQuarter,
		halfYear: s.selectedHalfYear,
		rangeStart: s.rangeStart,
		rangeEnd: s.rangeEnd
	});

	const isRanging = () => s.filterType === "between" && allowRange;

	const clearSelection = () => batch(() => {
		s.selectedDate = undefined;
		s.selectedEndDate = undefined;
		s.selectedYear = undefined;
		s.selectedMonth = undefined;
		s.selectedQuarter = undefined;
		s.selectedHalfYear = undefined;
		s.rangeStart = undefined;
		s.rangeEnd = undefined;
	});

	const handleDayClick = (day) => batch(() => {
		if(isRanging() && s.selectedDate && !s.selectedEndDate) {
			if(isBefore(day, s.selectedDate)) {
				s.selectedEndDate = s.selectedDate;
				s.selectedDate = day;
			} else {
				s.selectedEndDate = day;
			}

			return;
		}

		s.selectedDate = day;
		s.selectedEndDate = undefined;
	});

	const setPeriodValue = (value) => {
		if(s.periodType === "month") {
			s.selectedMonth = value;
		}

		if(s.periodType === "quarter") {
			s.selectedQuarter = value;
		}

		if(s.periodType === "half-year") {
			s.selectedHalfYear = value;
		}
	};

	const handlePeriodSelect = (year, value) => batch(() => {
		if(isRanging() && s.rangeStart && !s.rangeEnd) {
			if(year * 100 + value < s.rangeStart.year * 100 + s.rangeStart.value) {
				s.rangeEnd = s.rangeStart;
				s.rangeStart = freezeRange({ year, value });
			} else {
				s.rangeEnd = freezeRange({ year, value });
			}

			return;
		}

		s.selectedYear = year;
		setPeriodValue(value);

		if(isRanging()) {
			s.rangeStart = freezeRange({ year, value });
		} else {
			s.rangeStart = undefined;
		}

		s.rangeEnd = undefined;
	});

	const handleYearSelect = (year) => batch(() => {
		if(isRanging() && s.rangeStart && !s.rangeEnd) {
			if(year < s.rangeStart.year) {
				s.rangeEnd = s.rangeStart;
				s.rangeStart = freezeRange({ year, value: 0 });
			} else {
				s.rangeEnd = freezeRange({ year, value: 0 });
			}

			return;
		}

		s.selectedYear = year;
		s.rangeStart = isRanging() ? freezeRange({ year, value: 0 }) : undefined;
		s.rangeEnd = undefined;
	});

	const setPeriodType = (type) => batch(() => {
		s.periodType = type;
		clearSelection();
	});

	const setFilterType = (type) => {
		// A preset operator can't be changed.
		if(presetMode !== undefined) {
			return;
		}

		batch(() => {
			s.filterType = type;
			clearSelection();
		});
	};

	const isInRange = (year, value) => {
		if(!s.rangeStart || !s.rangeEnd) {
			return false;
		}

		const key = year * 100 + value;

		return key >= s.rangeStart.year * 100 + s.rangeStart.value && key <= s.rangeEnd.year * 100 + s.rangeEnd.value;
	};

	const isYearInRange = (year) => Boolean(s.rangeStart && s.rangeEnd && year >= s.rangeStart.year && year <= s.rangeEnd.year);

	// A controlled value replaces the selection whenever it differs from it.
	effect(() => {
		const value = readValue();

		untracked(() => {
			if(!value || valueKey(value) === valueKey(currentValue())) {
				return;
			}

			batch(() => {
				s.periodType = value.period || validDefaultPeriodType;
				s.filterType = presetMode !== undefined ? presetMode : (value.operator || defaultFilterType);
				s.selectedDate = value.startDate;
				s.selectedEndDate = value.endDate;
				s.selectedYear = value.year;
				s.selectedMonth = value.month;
				s.selectedQuarter = value.quarter;
				s.selectedHalfYear = value.halfYear;
				s.rangeStart = freezeRange(value.rangeStart);
				s.rangeEnd = freezeRange(value.rangeEnd);
			});
		});
	});

	// onChange on mount and after every change, like ReUI's effect.
	const last = { key: null };

	effect(() => {
		const value = currentValue();
		const key = valueKey(value);

		untracked(() => {
			if(key !== last.key) {
				last.key = key;

				[options.onValueChange, options.onChange].filter(Boolean).forEach((handler) => handler(value));
			}
		});
	});

	return {
		state: s,
		allowRange,
		years,
		currentValue,
		isRanging,
		setPeriodType,
		setFilterType,
		clearSelection,
		handleDayClick,
		handlePeriodSelect,
		handleYearSelect,
		isInRange,
		isYearInRange
	};
};

// Where a calendar month sits against today's month.
const monthPosition = (month) => {
	const today = new Date();

	if(!month || isSameMonth(month, today)) {
		return "current";
	}

	return month > today ? "future" : "past";
};

const filterToggle = (selector, i18n, options) => {
	const disabled = options.presetMode !== undefined;
	const trigger = (value) => TabsTrigger({ value, "aria-label": () => i18n().filterTypes[value], class: "py-1 font-normal" }, () => i18n().filterTypes[value]);

	return Tabs({
		value: () => selector.state.filterType,
		onValueChange: (value) => {
			if(!disabled && value) {
				selector.setFilterType(value);
			}
		}
	}, TabsList({ class: cn("bg-muted/80", disabled && "pointer-events-none opacity-50") },
		options.showIs !== false ? trigger("is") : null,
		trigger("before"),
		trigger("after"),
		options.showBetween ? trigger("between") : null));
};

const navButtons = (selector, i18n) => {
	const position = () => monthPosition(selector.state.calendarMonth);
	const go = (month) => {
		selector.state.calendarMonth = month;
	};

	return el("div", { class: "flex items-center" },
		when(() => position() !== "current", () => Button({
			variant: "ghost",
			class: "size-8.5",
			title: () => i18n().today,
			onclick: () => go(new Date())
		}, when(() => position() === "future", () => CornerUpLeftIcon(), () => CornerUpRightIcon()))),
		Button({ variant: "ghost", class: "size-8.5", onclick: () => go(subMonths(selector.state.calendarMonth, 1)) }, ChevronLeftIcon({ class: "size-4" })),
		Button({ variant: "ghost", class: "size-8.5", onclick: () => go(addMonths(selector.state.calendarMonth, 1)) }, ChevronRightIcon({ class: "size-4" })));
};

const periodTabs = (selector, i18n, periodTypes) => {
	const tabs = PERIODS.filter((tab) => !periodTypes || periodTypes.includes(tab.value));
	const label = (tab) => () => i18n().periodTypes[tab.key];

	return el("div", { class: "flex flex-wrap items-center justify-between gap-3" },
		Tabs({
			value: () => selector.state.periodType,
			onValueChange: (value) => {
				if(value) {
					selector.setPeriodType(value);
				}
			}
		}, TabsList(...tabs.map((tab) => TabsTrigger({ value: tab.value, "aria-label": label(tab), class: "px-1 py-1 font-normal sm:px-2.5" }, label(tab))))),
		when(() => selector.state.periodType === "day", () => navButtons(selector, i18n)));
};

/**
 * react-day-picker's range click, as ReUI feeds it back: the range is
 * computed from what is shown (hover included), and a click reports its
 * start (first click) or its end.
 */
const rangeClick = (selector, day) => {
	const s = selector.state;
	const from = s.selectedDate;
	const to = s.selectedDate && s.selectedEndDate ? s.selectedEndDate : (s.selectedDate ? s.hoverDate || s.selectedDate : undefined);
	const range = (() => {
		if(!from) {
			return { from: day, to: day };
		}

		if(!to) {
			return isSameDay(from, day) ? { from, to: day } : (isBefore(day, from) ? { from: day, to: from } : { from, to: day });
		}

		if(isSameDay(from, day) && isSameDay(to, day)) {
			return undefined;
		}

		if(isSameDay(from, day)) {
			return { from, to: day };
		}

		if(isSameDay(to, day)) {
			return { from: day, to: day };
		}

		return isBefore(day, from) ? { from: day, to } : { from, to: day };
	})();

	if(!range) {
		return;
	}

	selector.handleDayClick(range.from && !range.to ? range.from : range.to);
};

const dayPicker = (selector, i18n, options) => {
	const mobile = useIsMobile();
	const s = selector.state;
	// React keeps one DayPicker through month and mode changes, so its "last
	// focused day" (the Tab stop) survives them; here the Calendar is rebuilt.
	const carry = { day: null };
	const selected = () => {
		if(!selector.isRanging()) {
			return s.selectedDate;
		}

		if(s.selectedDate && s.selectedEndDate) {
			return { from: s.selectedDate, to: s.selectedEndDate };
		}

		return s.selectedDate ? { from: s.selectedDate, to: s.hoverDate || s.selectedDate } : undefined;
	};
	const calendarKey = () => [
		format(s.calendarMonth, "yyyy-MM"),
		selector.isRanging() ? "range" : "single",
		mobile() ? 1 : (options.showTwoMonths ? 2 : 1),
		read(options.weekStartsOn) || 0,
		JSON.stringify([i18n().months, i18n().weekdaysShort, i18n().weekdays])
	].join("|");

	// ReUI's formatters and classNames on react-day-picker: the caption and
	// weekday labels come from i18n, the built-in nav is hidden (the period
	// tabs carry it) and the months spread across the width.
	const dress = (calendar, labels, weekStartsOn) => {
		const months = calendar.firstElementChild;

		months.className = "flex flex-wrap items-start justify-between gap-5 w-full";
		[...months.children].forEach((node) => {
			if(node.tagName === "NAV") {
				node.className = "hidden";
				return;
			}

			node.className = "flex flex-col items-center min-w-0 flex-1";
		});
		// ReUI also passes formatMonthCaption, but react-day-picker v10 no longer
		// reads it (it became formatCaption), so the caption keeps the default
		// English "LLLL y" in every language. Only the weekdays are translated.
		[...calendar.querySelectorAll("table[role=grid]")].forEach((table) => {
			[...table.querySelectorAll("thead th")].forEach((th, column) => {
				const dayIndex = (weekStartsOn + column) % 7;

				th.textContent = labels.weekdaysShort[dayIndex] || labels.weekdays[dayIndex];
			});
		});
	};

	const build = () => untracked(() => {
		const labels = i18n();
		const weekStartsOn = read(options.weekStartsOn) || 0;
		const calendar = Calendar({
			mode: selector.isRanging() ? "range" : "single",
			month: s.calendarMonth,
			onMonthChange: (month) => {
				s.calendarMonth = month;
			},
			selected,
			onSelect: (_value, day) => {
				if(!day) {
					return;
				}

				if(selector.isRanging()) {
					rangeClick(selector, day);
				} else if(!(s.selectedDate && isSameDay(s.selectedDate, day))) {
					selector.handleDayClick(day);
				}
			},
			numberOfMonths: mobile() ? 1 : (options.showTwoMonths ? 2 : 1),
			showOutsideDays: true,
			weekStartsOn,
			class: "w-full shrink-0 p-0"
		});

		// The hover end of a range in progress.
		calendar.addEventListener("mouseover", (event) => {
			const button = event.target.closest("[data-date]");

			if(button && selector.isRanging()) {
				s.hoverDate = new Date(`${button.getAttribute("data-date")}T00:00:00`);
			}
		});
		calendar.addEventListener("mouseout", (event) => {
			const button = event.target.closest("[data-date]");

			if(button && !button.contains(event.relatedTarget) && selector.isRanging()) {
				s.hoverDate = undefined;
			}
		});

		calendar.addEventListener("focusin", (event) => {
			const button = event.target.closest("[data-date]");

			if(button) {
				carry.day = button.getAttribute("data-date");
			}
		});

		dress(calendar, labels, weekStartsOn);

		// TODO(qrp-shadcdn): components/calendar.js takes no initial focus day, so
		// the carried one is handed over as the focus/blur pair it listens to.
		const carried = carry.day && calendar.querySelector(`[data-date="${carry.day}"]`);

		if(carried) {
			carried.dispatchEvent(new FocusEvent("focus"));
			carried.dispatchEvent(new FocusEvent("blur"));
		}

		return calendar;
	});

	return el("div", { class: "flex w-full items-center justify-between" }, when(calendarKey, build));
};

const periodGrid = (selector, items, columns, selectedValue) => el("div", { class: "w-full space-y-6" },
	...selector.years().map((year) => el("div", {},
		el("div", { class: "text-muted-foreground mb-3 text-sm font-medium" }, String(year)),
		el("div", { class: "grid gap-2", style: `grid-template-columns: repeat(${columns}, minmax(0, 1fr));` },
			...items.map((item, index) => {
				const s = selector.state;
				const isSelected = () => s.selectedYear === year && selectedValue() === index;
				const isEdge = () => Boolean((s.rangeStart && s.rangeStart.year === year && s.rangeStart.value === index) ||
					(s.rangeEnd && s.rangeEnd.year === year && s.rangeEnd.value === index));

				return Button({
					size: "sm",
					variant: () => (isSelected() || isEdge() ? "default" : "outline"),
					class: () => cn(selector.isInRange(year, index) && !isSelected() && !isEdge() && "bg-accent dark:bg-accent/60"),
					onclick: () => selector.handlePeriodSelect(year, index)
				}, item);
			})))));

const yearList = (selector) => el("div", { class: "grid grid-cols-2 gap-2" },
	...selector.years().map((year) => {
		const s = selector.state;
		const isSelected = () => s.selectedYear === year && !s.rangeStart && !s.rangeEnd;
		const isEdge = () => Boolean((s.rangeStart && s.rangeStart.year === year) || (s.rangeEnd && s.rangeEnd.year === year));

		return Button({
			size: "sm",
			variant: () => (isSelected() || isEdge() ? "default" : "outline"),
			class: () => cn(selector.isYearInRange(year) && !isSelected() && !isEdge() && "bg-accent dark:bg-accent/60"),
			onclick: () => selector.handleYearSelect(year)
		}, String(year));
	}));

const periodView = (selector, i18n, period) => {
	const labels = i18n();
	const s = selector.state;
	const views = {
		month: () => periodGrid(selector, labels.monthsShort, 3, () => s.selectedMonth),
		quarter: () => periodGrid(selector, labels.quarters, 4, () => s.selectedQuarter),
		"half-year": () => periodGrid(selector, labels.halfYears, 2, () => s.selectedHalfYear),
		year: () => yearList(selector)
	};

	return el("div", { class: "-mr-3 w-full" }, ScrollArea({ class: "h-[200px] w-full pe-3" }, views[period] ? views[period]() : null));
};

/**
 * `DateSelector(props)` — see the file header for the value.
 *
 * @param {object} [props]
 * @param {object|Function|Array} [props.value] the value: plain, thunk, or `[state, key]`
 * @param {object} [props.defaultValue] the initial value when `value` is not given
 * @param {Function} [props.onValueChange] (value) => void, also called once on mount
 * @param {Function} [props.onChange] ReUI's name for onValueChange (both are called)
 * @param {boolean} [props.allowRange] offer "between" (default true)
 * @param {string[]} [props.periodTypes] periods offered (default all five)
 * @param {string} [props.defaultPeriodType] "day"
 * @param {string} [props.defaultFilterType] "is"
 * @param {string} [props.presetMode] a fixed operator (the toggle is disabled)
 * @param {boolean} [props.showInput] the text field (default true)
 * @param {boolean} [props.showTwoMonths] two calendar months on wide screens (default true)
 * @param {string} [props.label] heading before the operator toggle
 * @param {number} [props.yearRange] (default 10)
 * @param {number} [props.baseYear]
 * @param {number} [props.minYear] first listed year (default 2015)
 * @param {number} [props.maxYear] last listed year (default 2026)
 * @param {object|Function} [props.i18n] label overrides (merged over the defaults)
 * @param {string} [props.inputHint] makes the field editable; shown as its placeholder while focused
 * @param {string|Function} [props.dayDateFormat] date-fns format (default "MM/dd/yyyy")
 * @param {string[]} [props.dayDateFormats] formats tried when parsing typed days
 * @param {number|Function} [props.weekStartsOn] 0 (Sunday) … 6
 * @returns {HTMLElement}
 */
export const DateSelector = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, [
		"class", "value", "defaultValue", "onValueChange", "onChange", "allowRange", "periodTypes", "defaultPeriodType", "defaultFilterType", "presetMode",
		"showInput", "showTwoMonths", "label", "yearRange", "baseYear", "minYear", "maxYear", "i18n", "inputHint",
		"dayDateFormat", "dayDateFormats", "weekStartsOn"
	]);
	const allowRange = own.allowRange !== false;
	// onValueChange is the house name; onChange (ReUI's) still works.
	const notify = (next) => {
		[own.onValueChange, own.onChange].filter(Boolean).forEach((handler) => handler(next));
	};
	const value = controllable(own.value, own.defaultValue, notify);
	const readValue = value.get;
	const onChange = value.set;
	const i18n = () => Object.assign({}, DEFAULT_DATE_SELECTOR_I18N, read(own.i18n));
	const dayDateFormat = () => read(own.dayDateFormat) || "MM/dd/yyyy";

	const selector = createDateSelector({
		value: readValue,
		onChange,
		defaultPeriodType: own.defaultPeriodType,
		defaultFilterType: own.defaultFilterType,
		presetMode: own.presetMode,
		allowRange,
		yearRange: own.yearRange === undefined ? 10 : own.yearRange,
		baseYear: own.baseYear,
		minYear: own.minYear === undefined ? 2015 : own.minYear,
		maxYear: own.maxYear === undefined ? 2026 : own.maxYear,
		periodTypes: own.periodTypes
	});

	const displayValue = () => formatDateValue(selector.currentValue(), i18n(), dayDateFormat());
	const field = state({ text: untracked(displayValue), focused: false });

	// The field follows the selection, except while it is being typed in.
	effect(() => {
		const display = displayValue();

		untracked(() => {
			if(!field.focused) {
				field.text = display;
			}
		});
	});

	const dateFormats = () => {
		const first = dayDateFormat();

		if(own.dayDateFormats && own.dayDateFormats.length > 0) {
			return own.dayDateFormats.includes(first) ? own.dayDateFormats.slice() : [first].concat(own.dayDateFormats);
		}

		return [...new Set([first, "dd/MM/yyyy", "yyyy-MM-dd", "MM-dd-yyyy", "dd-MM-yyyy"])];
	};

	// Typed text → a value: a year ("2025"), a quarter ("Q4", "Q1 2025"), or a day.
	const parseInput = (text) => {
		const trimmed = text.trim();
		const operator = own.presetMode !== undefined ? own.presetMode : selector.state.filterType;

		if(!trimmed) {
			return null;
		}

		if(/^\d{4}$/.test(trimmed)) {
			const year = parseInt(trimmed, 10);

			if(year >= 1900 && year <= 2100) {
				return { period: "year", operator, year };
			}
		}

		const quarterMatch = trimmed.match(/^Q([1-4])(?:\s+(\d{4}))?$/i);

		if(quarterMatch) {
			const year = quarterMatch[2] ? parseInt(quarterMatch[2], 10) : new Date().getFullYear();

			if(year >= 1900 && year <= 2100) {
				return { period: "quarter", operator, year, quarter: parseInt(quarterMatch[1], 10) - 1 };
			}
		}

		const day = dateFormats().map((dateFormat) => parse(trimmed, dateFormat, new Date())).find((parsed) => !isNaN(parsed.getTime()));

		return day ? { period: "day", operator, startDate: day } : null;
	};

	const shown = () => (own.inputHint ? field.text : displayValue());

	const input = own.showInput === false ? null : el("div", { class: "relative" },
		Input({
			type: "text",
			value: shown,
			readonly: !own.inputHint,
			placeholder: () => (field.focused && own.inputHint ? own.inputHint : i18n().placeholder),
			onfocus: () => {
				field.focused = true;
			},
			onblur: () => {
				field.focused = false;

				// Back to the selection when the text didn't parse.
				if(!parseInput(field.text)) {
					field.text = displayValue();
				}
			},
			oninput: (event) => {
				field.text = event.target.value;

				const parsed = parseInput(field.text);

				if(parsed) {
					onChange(parsed);
				}
			}
		}),
		when(() => Boolean(shown()), () => el("button", { type: "button", class: CLEAR_BUTTON, onclick: () => selector.clearSelection() }, XIcon({ class: "size-4" }))));

	return el("div", Object.assign({}, rest, { class: cn("w-full space-y-4 sm:w-[470px]", own.class) }),
		el("div", { class: "flex flex-wrap items-center gap-3" },
			own.label ? el("h3", { class: "text-sm font-medium", "data-slot": "data-selector-label" }, own.label) : null,
			filterToggle(selector, i18n, { showBetween: allowRange, presetMode: own.presetMode })),
		input,
		periodTabs(selector, i18n, own.periodTypes),
		when(() => `${selector.state.periodType}|${selector.state.periodType === "day" ? "" : JSON.stringify(i18n())}`, (key) => {
			const period = key.split("|")[0];

			if(period === "day") {
				return el("div", { class: "w-full pb-1" }, dayPicker(selector, i18n, { showTwoMonths: own.showTwoMonths !== false, weekStartsOn: own.weekStartsOn }));
			}

			return periodView(selector, i18n, period);
		}));
};
