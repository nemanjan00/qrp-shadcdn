/**
 * components/calendar.js — Calendar: a zero-dependency month grid with the
 * look of shadcn's react-day-picker wrapper.
 *
 *   Calendar({ mode: "single", selected: [form, "date"] })
 *   Calendar({ mode: "range", selected: () => s.range, onSelect: (r) => { s.range = r; }, numberOfMonths: 2 })
 *
 * Selection value by mode: single → Date | undefined, multiple → Date[],
 * range → { from, to } | undefined. `selected` is a value, a thunk, or a
 * `[state, "key"]` tuple (two-way); `onSelect(value, day)` reports changes.
 * Arrow keys / Home / End / PageUp / PageDown (Shift = year) move focus.
 *
 * Like react-day-picker, the parts can be restyled and replaced:
 * `classNames` (react-day-picker's keys: `day`, `nav`, `month_caption`, `weekday`,
 * `today`, `range_start`…; a key given replaces that part's default classes) and
 * `components` (`DayButton`, `Dropdown`, `MonthsDropdown`, `YearsDropdown`,
 * `DropdownNav`, `CaptionLabel`, `MonthGrid`, `WeekNumber`, `Chevron`), each a
 * function of react-day-picker's props (with `class` and `children`) returning a node.
 * https://ui.shadcn.com/docs/components/calendar
 */

import { el, state, untracked } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, controllable } from "../utils/index.js";
import {
	startOfDay, startOfMonth, addMonths, addDays, startOfWeek, sameDay, sameMonth, dayDiff, isoDay,
	monthWeeks, matchesDay, formatDate
} from "../utils/dates.js";
import { buttonVariants, Button } from "./button.js";
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "../icons/index.js";

const OWN = [
	"class", "mode", "selected", "onSelect", "month", "defaultMonth", "onMonthChange", "numberOfMonths",
	"disabled", "hidden", "showOutsideDays", "weekStartsOn", "captionLayout", "startMonth", "endMonth",
	"locale", "buttonVariant", "required", "fixedWeeks", "today", "autoFocus", "classNames", "components",
	"formatters", "hideNavigation", "hideWeekdays", "showWeekNumber", "modifiers", "modifiersClassNames",
	"excludeDisabled", "numerals", "min", "max", "disableNavigation", "labels"
];

const YEARS_BACK = 100;
const MAX_SKIP = 366;

const DAY_BUTTON = "flex aspect-square size-auto w-full min-w-(--cell-size) flex-col gap-1 leading-none font-normal group-data-[focused=true]/day:relative group-data-[focused=true]/day:z-10 group-data-[focused=true]/day:border-ring group-data-[focused=true]/day:ring-[3px] group-data-[focused=true]/day:ring-ring/50 data-[range-end=true]:rounded-md data-[range-end=true]:rounded-r-md data-[range-end=true]:bg-primary data-[range-end=true]:text-primary-foreground data-[range-middle=true]:rounded-none data-[range-middle=true]:bg-accent data-[range-middle=true]:text-accent-foreground data-[range-start=true]:rounded-md data-[range-start=true]:rounded-l-md data-[range-start=true]:bg-primary data-[range-start=true]:text-primary-foreground data-[selected-single=true]:bg-primary data-[selected-single=true]:text-primary-foreground dark:hover:text-accent-foreground [&>span]:text-xs [&>span]:opacity-70";

const NAV_BUTTON = "size-(--cell-size) p-0 select-none aria-disabled:opacity-50";

/** react-day-picker's visually-hidden live region next to the dropdowns. */
const VISUALLY_HIDDEN = {
	border: "0",
	clip: "rect(0 0 0 0)",
	height: "1px",
	margin: "-1px",
	overflow: "hidden",
	padding: "0",
	position: "absolute",
	width: "1px",
	whiteSpace: "nowrap",
	wordWrap: "normal"
};

/** The default classes per part (shadcn's new-york v4 wrapper), by react-day-picker key. */
const defaultClassNames = (showWeekNumber, layout) => ({
	months: "relative flex flex-col gap-4 md:flex-row",
	month: "flex w-full flex-col gap-4",
	nav: "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
	button_previous: NAV_BUTTON,
	button_next: NAV_BUTTON,
	month_caption: "flex h-(--cell-size) w-full items-center justify-center px-(--cell-size)",
	dropdowns: "flex h-(--cell-size) w-full items-center justify-center gap-1.5 text-sm font-medium",
	dropdown_root: "relative rounded-md border border-input shadow-xs has-focus:border-ring has-focus:ring-[3px] has-focus:ring-ring/50",
	dropdown: "absolute inset-0 bg-popover opacity-0",
	caption_label: cn("font-medium select-none", layout === "label"
		? "text-sm"
		: "flex h-8 items-center gap-1 rounded-md pr-1 pl-2 text-sm [&>svg]:size-3.5 [&>svg]:text-muted-foreground"),
	month_grid: "w-full border-collapse",
	weekdays: "flex",
	weekday: "flex-1 rounded-md text-[0.8rem] font-normal text-muted-foreground select-none",
	weeks: "",
	week: "mt-2 flex w-full",
	week_number_header: "w-(--cell-size) select-none",
	week_number: "text-[0.8rem] text-muted-foreground select-none",
	day: cn(
		"group/day relative aspect-square h-full w-full p-0 text-center select-none [&:last-child[data-selected=true]_button]:rounded-r-md",
		showWeekNumber ? "[&:nth-child(2)[data-selected=true]_button]:rounded-l-md" : "[&:first-child[data-selected=true]_button]:rounded-l-md"
	),
	range_start: "rounded-l-md bg-accent",
	range_middle: "rounded-none",
	range_end: "rounded-r-md bg-accent",
	today: "rounded-md bg-accent text-accent-foreground data-[selected=true]:rounded-none",
	outside: "text-muted-foreground aria-selected:text-muted-foreground",
	disabled: "text-muted-foreground opacity-50",
	hidden: "invisible"
});

/** Selection queries for the three modes. */
const selection = (mode, value) => {
	if(mode === "range") {
		const range = value || {};

		return {
			has: (day) => {
				if(range.from && range.to) {
					return dayDiff(day, range.from) >= 0 && dayDiff(day, range.to) <= 0;
				}

				return sameDay(day, range.from);
			},
			start: (day) => sameDay(day, range.from),
			end: (day) => sameDay(day, range.to),
			first: () => range.from
		};
	}

	if(mode === "multiple") {
		const days = value || [];

		return {
			has: (day) => days.some((one) => sameDay(one, day)),
			start: () => false,
			end: () => false,
			first: () => days[0]
		};
	}

	return {
		has: (day) => sameDay(value, day),
		start: () => false,
		end: () => false,
		first: () => value
	};
};

/** Does the range `from…to` contain a day matching `matcher`? */
const rangeHits = (from, to, matcher) => {
	const length = dayDiff(to, from) + 1;

	return Array.from({ length: Math.max(0, length) }, (_, i) => addDays(from, i)).some((day) => matchesDay(day, matcher));
};

/**
 * react-day-picker's addToRange: the range after clicking `day`. A first
 * click selects that one day (`to` stays open while `min` is set); a click
 * on a complete range moves its nearer end (before the start: the start,
 * after it: the end); clicking the lone day again clears it unless
 * `required`. A range longer than `max` or shorter than `min` days restarts
 * at the click.
 */
const addToRange = (day, value, min, max, required) => {
	const from = value ? value.from : undefined;
	const to = value ? value.to : undefined;
	const pick = () => {
		if(!from) {
			return { from: day, to: min > 0 ? undefined : day };
		}

		if(!to) {
			if(sameDay(from, day)) {
				if(min === 0) {
					return { from, to: day };
				}

				return required ? { from, to: undefined } : undefined;
			}

			return dayDiff(day, from) < 0 ? { from: day, to: from } : { from, to: day };
		}

		if(sameDay(from, day) && sameDay(to, day)) {
			return required ? { from, to } : undefined;
		}

		if(sameDay(from, day)) {
			return { from, to: min > 0 ? undefined : day };
		}

		if(sameDay(to, day)) {
			return { from: day, to: min > 0 ? undefined : day };
		}

		return dayDiff(day, from) < 0 ? { from: day, to } : { from, to: day };
	};
	const range = pick();

	if(range && range.from && range.to) {
		const length = dayDiff(range.to, range.from);

		if((max > 0 && length > max) || (min > 1 && length < min)) {
			return { from: day, to: undefined };
		}
	}

	return range;
};

/** The next selection value after clicking `day`. */
const nextSelection = (mode, value, day, options) => {
	if(mode === "multiple") {
		const days = value || [];

		if(days.some((one) => sameDay(one, day))) {
			const rest = days.filter((one) => !sameDay(one, day));

			return options.required && rest.length === 0 ? days : rest;
		}

		return days.concat([day]);
	}

	if(mode === "range") {
		const next = addToRange(day, value, options.min || 0, options.max || 0, Boolean(options.required));

		// excludeDisabled: a range that would span a disabled day restarts at the click.
		if(next && next.from && next.to && options.excludeDisabled && options.disabled && rangeHits(next.from, next.to, options.disabled)) {
			return { from: day, to: undefined };
		}

		return next;
	}

	if(sameDay(value, day) && !options.required) {
		return undefined;
	}

	return day;
};

/** react-day-picker's (date-fns `getWeek`) week number: week 1 holds January 1st. */
const weekNumberOf = (day, weekStartsOn) => {
	const start = startOfWeek(day, weekStartsOn);
	const nextYear = startOfWeek(new Date(day.getFullYear() + 1, 0, 1), weekStartsOn);
	const yearStart = dayDiff(day, nextYear) >= 0 ? nextYear : startOfWeek(new Date(day.getFullYear(), 0, 1), weekStartsOn);

	return Math.round(dayDiff(start, yearStart) / 7) + 1;
};

/** Split react-day-picker style props into el() props and `children`. */
const withoutChildren = (props) => {
	const { children, ...rest } = props;

	return [rest, [].concat(children === undefined ? [] : children)];
};

/** The default part renderers, by react-day-picker component name. */
const DEFAULTS = {
	Chevron: ({ orientation, class: className, disabled }) => {
		const icon = { left: ChevronLeftIcon, right: ChevronRightIcon }[orientation] || ChevronDownIcon;

		// react-day-picker hands a disabled nav button's Chevron `disabled`,
		// which shadcn's spreads onto the <svg>.
		return icon({ class: cn("size-4", className), disabled: disabled ? "" : null });
	},
	CaptionLabel: (props) => {
		const [rest, children] = withoutChildren(props);

		return el("span", rest, ...children);
	},
	DropdownNav: (props) => {
		const [rest, children] = withoutChildren(props);

		return el("div", rest, ...children);
	},
	MonthGrid: (props) => {
		const [rest, children] = withoutChildren(props);

		return el("table", rest, ...children);
	},
	WeekNumber: (props) => {
		const [rest, children] = withoutChildren(props);
		const cell = Object.fromEntries(Object.entries(rest).filter(([key]) => key !== "week"));

		return el("td", cell, el("div", { class: "flex size-(--cell-size) items-center justify-center text-center" }, ...children));
	}
};

/**
 * `Calendar(props)` — see the file header for the selection model.
 *
 * @param {object} [props]
 * @param {("single"|"multiple"|"range")} [props.mode] default "single"; with no mode, `selected` or
 *   `onSelect` the days are plain cells (nothing to select), as react-day-picker draws them
 * @param {*} [props.selected] value, thunk, or `[state, "key"]`
 * @param {Function} [props.onSelect] (value, day) => void
 * @param {*} [props.month] displayed month: Date, thunk, or `[state, "key"]`
 * @param {Date} [props.defaultMonth] initial month when uncontrolled
 * @param {Function} [props.onMonthChange] (month) => void
 * @param {number} [props.numberOfMonths] months side by side (default 1)
 * @param {*} [props.disabled] matcher: Date, Date[], fn, {before}, {after}, {from,to}, {dayOfWeek}
 * @param {*} [props.hidden] matcher for days not rendered at all
 * @param {boolean} [props.excludeDisabled] range mode: a range may not span a disabled day
 * @param {number} [props.min] range mode: the fewest nights a range may span (react-day-picker's `min`)
 * @param {number} [props.max] range mode: the most nights a range may span
 * @param {boolean} [props.showOutsideDays] default true
 * @param {boolean} [props.fixedWeeks] always render 6 weeks
 * @param {boolean} [props.showWeekNumber] add a week-number column
 * @param {boolean} [props.hideNavigation] no previous/next buttons
 * @param {boolean} [props.disableNavigation] stay on the shown months: previous/next and the dropdowns are disabled
 * @param {boolean} [props.hideWeekdays] no weekday header row
 * @param {number} [props.weekStartsOn] 0 = Sunday (default) … 6
 * @param {("label"|"dropdown"|"dropdown-months"|"dropdown-years")} [props.captionLayout]
 * @param {Date} [props.startMonth] first navigable month
 * @param {Date} [props.endMonth] last navigable month
 * @param {string|{code: string, labels?: object}} [props.locale] BCP 47 tag (or a date-fns style locale
 *   object) for dates; a react-day-picker v10 locale object's `labels` translate the aria labels
 * @param {object} [props.labels] react-day-picker's aria labels, each a string or a function:
 *   `labelNav`, `labelPrevious(month)`, `labelNext(month)`, `labelGrid(month)`,
 *   `labelDayButton(date, modifiers)`, `labelGridcell(date, modifiers)`, `labelWeekday(date)`,
 *   `labelWeekNumber(number)`, `labelWeekNumberHeader`, `labelMonthDropdown`, `labelYearDropdown`
 * @param {boolean} [props.required] clicking the selected day keeps it selected
 * @param {string} [props.buttonVariant] nav button variant (default "ghost")
 * @param {object} [props.classNames] classes per part, by react-day-picker key (replace the defaults)
 * @param {object} [props.components] part renderers, by react-day-picker component name
 * @param {object} [props.formatters] `formatCaption`, `formatDay`, `formatMonthDropdown`,
 *   `formatYearDropdown`, `formatWeekdayName`, `formatWeekNumber` (each `(value) => string`)
 * @param {object} [props.modifiers] extra day modifiers: `{ name: matcher }`
 * @param {object} [props.modifiersClassNames] classes for a day cell per modifier name
 * @param {boolean} [props.autoFocus] mark the tab-stop day `data-autofocus`, so a
 *   Popover/Dialog opening around the calendar focuses that day
 * @returns {HTMLElement}
 */
export const Calendar = (...args) => {
	const { props } = parseArgs(args);
	const [own, rest] = pick(props, OWN);
	const mode = own.mode || "single";
	// react-day-picker draws plain, unclickable day cells without a `mode`.
	// qrp-shadcdn's mode defaults to "single", so a Calendar is a display only
	// when it names no mode and takes no selection either.
	const interactive = Boolean(own.mode) || own.selected !== undefined || typeof own.onSelect === "function";
	const locale = own.locale && typeof own.locale === "object" ? own.locale.code : own.locale;
	const weekStartsOn = own.weekStartsOn || 0;
	const showOutside = own.showOutsideDays !== false;
	const count = own.numberOfMonths || 1;
	const layout = own.captionLayout || "label";
	const today = startOfDay(own.today || new Date());
	const classes = Object.assign(defaultClassNames(own.showWeekNumber, layout), own.classNames);
	const parts = Object.assign({}, DEFAULTS, own.components);
	const formatters = own.formatters || {};
	const customModifiers = own.modifiers || {};
	const modifierClasses = own.modifiersClassNames || {};
	const selected = controllable(own.selected, undefined, own.onSelect ? (value) => own.onSelect(value, ui.clicked) : undefined);
	const initial = selection(mode, untracked(selected.get)).first();
	const view = controllable(own.month, startOfMonth(own.defaultMonth || initial || today), own.onMonthChange);
	// react-day-picker's getNavMonths: a year dropdown bounds navigation to
	// the last 100 years up to the end of this one unless told otherwise.
	const hasYearDropdown = layout === "dropdown" || layout === "dropdown-years";
	const startMonth = own.startMonth ? startOfMonth(own.startMonth) : (hasYearDropdown ? new Date(today.getFullYear() - YEARS_BACK, 0, 1) : null);
	const endMonth = own.endMonth ? startOfMonth(own.endMonth) : (hasYearDropdown ? new Date(today.getFullYear(), 11, 1) : null);
	// focus: the focused day; last: the day focused before it (react-day-picker's
	// lastFocused, set on blur); clicked: the day behind the latest onSelect.
	const ui = state({ focus: null, last: null, clicked: null });

	const format = (name, value, fallback) => (formatters[name] ? formatters[name](value) : fallback());
	// react-day-picker's labels: the `labels` prop over the locale object's.
	const labels = Object.assign({}, own.locale && typeof own.locale === "object" ? own.locale.labels : null, own.labels);
	const labelOf = (name, fallback, ...values) => {
		const value = labels[name];

		if(typeof value === "function") {
			return value(...values);
		}

		return value === undefined ? fallback() : value;
	};
	const captionText = (month) => format("formatCaption", month, () => formatDate(month, { month: "long", year: "numeric" }, locale));

	// Days outside the navigable months are hidden, as react-day-picker does.
	const outsideNav = (day) => (startMonth !== null && dayDiff(day, startMonth) < 0) ||
		(endMonth !== null && dayDiff(day, addMonths(endMonth, 1)) >= 0);
	const isHidden = (day) => matchesDay(day, own.hidden) || outsideNav(day);
	const isDisabled = (day) => matchesDay(day, own.disabled) || outsideNav(day);

	const firstMonth = () => startOfMonth(view.get());

	const canGo = (delta) => {
		const target = addMonths(firstMonth(), delta);

		if(own.disableNavigation) {
			return false;
		}

		if(delta < 0 && startMonth) {
			return dayDiff(target, startMonth) >= 0;
		}

		if(delta > 0 && endMonth) {
			return dayDiff(addMonths(target, count - 1), endMonth) <= 0;
		}

		return true;
	};

	const go = (delta) => {
		if(canGo(delta)) {
			view.set(addMonths(firstMonth(), delta));
		}
	};

	const inView = (day) => {
		const first = firstMonth();
		const offset = (day.getFullYear() - first.getFullYear()) * 12 + day.getMonth() - first.getMonth();

		return offset >= 0 && offset < count;
	};

	// Days that can hold focus: shown, in a displayed month, not disabled or hidden.
	const focusable = (day) => inView(day) && !isDisabled(day) && !isHidden(day);

	// The one day in the Tab order, as react-day-picker picks it: the last focused
	// day, else the first selected day, else today, else the first focusable day.
	const tabTarget = () => {
		const last = ui.last ? new Date(`${ui.last}T00:00:00`) : null;

		if(last && focusable(last)) {
			return ui.last;
		}

		const first = firstMonth();
		const days = Array.from({ length: count }, (_, i) => addMonths(first, i))
			.flatMap((month) => Array.from({ length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate() }, (__, d) => addDays(month, d)))
			.filter(focusable);
		const query = selection(mode, selected.get());
		const pick = days.find((day) => query.has(day)) || days.find((day) => sameDay(day, today)) || days[0];

		return pick ? isoDay(pick) : isoDay(first);
	};

	const root = el("div", Object.assign({ "data-slot": "calendar" }, rest, {
		class: cn(
			"group/calendar w-fit bg-background p-3 [--cell-size:--spacing(8)] [[data-slot=card-content]_&]:bg-transparent [[data-slot=popover-content]_&]:bg-transparent",
			own.class
		)
	}));

	const focusDay = (day) => {
		ui.focus = isoDay(day);

		if(!inView(day)) {
			if(own.disableNavigation) {
				return;
			}

			view.set(startOfMonth(dayDiff(day, firstMonth()) < 0 ? day : addMonths(day, 1 - count)));
		}

		const button = root.querySelector(`[data-date="${isoDay(day)}"]`);

		if(button) {
			button.focus();
		}
	};

	const select = (day) => {
		ui.clicked = day;
		selected.set(nextSelection(mode, selected.get(), day, own));
	};

	const moveBy = (from, step, unit) => {
		const shift = (day) => (unit === "month" ? new Date(day.getFullYear(), day.getMonth() + step, day.getDate()) : addDays(day, step));
		const tries = Array.from({ length: MAX_SKIP });
		const found = tries.reduce((acc) => {
			if(acc.done) {
				return acc;
			}

			const next = shift(acc.day);

			return { day: next, done: !isDisabled(next) };
		}, { day: from, done: false });

		return found.done ? found.day : from;
	};

	const onKeyDown = (event) => {
		const target = event.target.closest("[data-date]");

		if(!target) {
			return;
		}

		const day = new Date(`${target.getAttribute("data-date")}T00:00:00`);
		const moves = {
			ArrowLeft: () => moveBy(day, -1, "day"),
			ArrowRight: () => moveBy(day, 1, "day"),
			ArrowUp: () => moveBy(day, -7, "day"),
			ArrowDown: () => moveBy(day, 7, "day"),
			Home: () => startOfWeek(day, weekStartsOn),
			End: () => addDays(startOfWeek(day, weekStartsOn), 6),
			PageUp: () => moveBy(day, event.shiftKey ? -12 : -1, "month"),
			PageDown: () => moveBy(day, event.shiftKey ? 12 : 1, "month")
		};

		if(moves[event.key]) {
			event.preventDefault();
			focusDay(moves[event.key]());
		}
	};

	/** The day's modifiers, react-day-picker style; flags that can change are getters. */
	const modifiersOf = (day, outside, hidden, disabled) => {
		const iso = isoDay(day);
		const query = () => selection(mode, selected.get());
		const flags = {
			outside,
			hidden,
			disabled,
			today: sameDay(day, today),
			// Outside days take the selection too, as in react-day-picker.
			get selected() {
				return query().has(day);
			},
			get range_start() {
				return mode === "range" && query().start(day);
			},
			get range_end() {
				return mode === "range" && query().end(day);
			},
			get range_middle() {
				return this.selected && mode === "range" && !this.range_start && !this.range_end;
			},
			get focused() {
				return ui.focus === iso;
			}
		};

		Object.keys(customModifiers).forEach((name) => {
			flags[name] = matchesDay(day, customModifiers[name]);
		});

		return flags;
	};

	const dayLabel = (day, modifiers) => labelOf("labelDayButton", () => [
		modifiers.today ? "Today, " : "",
		formatDate(day, { dateStyle: "full" }, locale),
		modifiers.selected ? ", selected" : ""
	].join(""), day, modifiers);

	const dayCell = (day, month) => {
		const outside = !sameMonth(day, month);
		const iso = isoDay(day);
		const hidden = (outside && !showOutside) || isHidden(day);
		const disabled = isDisabled(day);
		const modifiers = modifiersOf(day, outside, hidden, disabled);
		const custom = Object.keys(customModifiers).filter((name) => modifiers[name] && modifierClasses[name]).map((name) => modifierClasses[name]);

		if(hidden) {
			return el("td", { role: "gridcell", class: cn(classes.day, classes.hidden, custom) });
		}

		const children = [format("formatDay", day, () => String(day.getDate()))];

		if(!interactive) {
			// react-day-picker's labelGridcell: the date, "Today, " first, no state.
			return el("td", {
				role: "gridcell",
				"data-day": day.toLocaleDateString(),
				"data-today": modifiers.today ? "true" : null,
				"data-outside": outside ? "true" : null,
				"data-disabled": disabled ? "true" : null,
				"aria-label": labelOf("labelGridcell", () => `${modifiers.today ? "Today, " : ""}${formatDate(day, { dateStyle: "full" }, locale)}`, day, modifiers),
				class: cn(classes.day, modifiers.today && classes.today, outside && classes.outside, disabled && classes.disabled, custom)
			}, ...children);
		}

		const buttonProps = {
			day: { date: day, outside, isoDate: iso },
			modifiers,
			locale,
			"data-date": iso,
			"aria-label": () => dayLabel(day, modifiers),
			tabindex: () => (tabTarget() === iso ? "0" : "-1"),
			"data-autofocus": own.autoFocus ? () => (tabTarget() === iso ? "true" : null) : null,
			disabled,
			onclick: () => select(day),
			onfocus: () => {
				ui.focus = iso;
			},
			// Keyboard moves set `focus` to the target first, so (as in
			// react-day-picker) the day left behind records the new one.
			onblur: () => {
				ui.last = ui.focus;
				ui.focus = null;
			}
		};

		return el("td", {
			role: "gridcell",
			"data-day": day.toLocaleDateString(),
			"data-selected": () => (modifiers.selected ? "true" : null),
			"data-today": modifiers.today ? "true" : null,
			"data-outside": outside ? "true" : null,
			"data-disabled": disabled ? "true" : null,
			"data-focused": () => (modifiers.focused ? "true" : null),
			"aria-selected": () => (modifiers.selected ? "true" : null),
			class: () => cn(
				classes.day,
				modifiers.range_start && classes.range_start,
				modifiers.range_middle && classes.range_middle,
				modifiers.range_end && classes.range_end,
				modifiers.today && classes.today,
				outside && classes.outside,
				disabled && classes.disabled,
				custom
			)
		}, parts.DayButton
			? parts.DayButton(Object.assign(buttonProps, { children }))
			: CalendarDayButton(buttonProps, ...children));
	};

	const weekdayNames = () => monthWeeks(today, weekStartsOn)[0].map((day) => ({
		short: format("formatWeekdayName", day, () => formatDate(day, { weekday: "short" }, locale).slice(0, 2)),
		long: labelOf("labelWeekday", () => formatDate(day, { weekday: "long" }, locale), day)
	}));

	const yearRange = () => {
		const from = startMonth ? startMonth.getFullYear() : today.getFullYear() - YEARS_BACK;
		const to = endMonth ? endMonth.getFullYear() : today.getFullYear();

		return Array.from({ length: to - from + 1 }, (_, i) => from + i);
	};

	/** react-day-picker's Dropdown: a native <select> under its styled label. */
	const defaultDropdown = (props) => {
		const options = props.options || [];
		const current = options.find((option) => option.value === props.value);

		return el("span", { class: classes.dropdown_root, "data-disabled": String(Boolean(props.disabled)) },
			el("select", {
				"aria-label": props["aria-label"],
				disabled: Boolean(props.disabled),
				class: cn(classes.dropdown, props.class),
				onchange: props.onChange
			}, ...options.map((option) => el("option", { value: String(option.value), selected: option.value === props.value, disabled: option.disabled }, option.label))),
			el("span", {
				"aria-hidden": "true",
				class: classes.caption_label
			}, current ? current.label : "", parts.Chevron({ orientation: "down" })));
	};

	const dropdownPart = (name, props) => (parts[name] || parts.Dropdown || defaultDropdown)(props);

	const caption = (month) => {
		const label = captionText(month);

		if(layout === "label") {
			return el("div", { class: classes.month_caption },
				parts.CaptionLabel({
					role: "status",
					"aria-live": "polite",
					class: classes.caption_label,
					children: [label]
				}));
		}

		// react-day-picker's onChange takes a change event: anything with target.value.
		const onMonth = (event) => view.set(new Date(month.getFullYear(), Number(event.target.value), 1));
		const onYear = (event) => view.set(new Date(Number(event.target.value), month.getMonth(), 1));
		const months = Array.from({ length: 12 }, (_, i) => {
			const date = new Date(month.getFullYear(), i, 1);
			const outOfRange = (startMonth && dayDiff(date, startMonth) < 0) || (endMonth && dayDiff(date, endMonth) > 0);

			return { value: i, label: format("formatMonthDropdown", date, () => formatDate(date, { month: "short" }, locale)), disabled: Boolean(outOfRange) };
		});
		const years = yearRange().map((year) => ({
			value: year,
			label: format("formatYearDropdown", new Date(year, 0, 1), () => String(year)),
			disabled: false
		}));
		const monthControl = layout === "dropdown-years"
			? el("span", {}, months[month.getMonth()].label)
			: dropdownPart("MonthsDropdown", { "aria-label": labelOf("labelMonthDropdown", () => "Choose the Month"), options: months, value: month.getMonth(), onChange: onMonth, disabled: Boolean(own.disableNavigation) });
		const yearControl = layout === "dropdown-months"
			? el("span", {}, format("formatYearDropdown", month, () => String(month.getFullYear())))
			: dropdownPart("YearsDropdown", { "aria-label": labelOf("labelYearDropdown", () => "Choose the Year"), options: years, value: month.getFullYear(), onChange: onYear, disabled: Boolean(own.disableNavigation) });

		return el("div", { class: classes.month_caption },
			parts.DropdownNav({
				class: classes.dropdowns,
				children: [monthControl, yearControl, el("span", { role: "status", "aria-live": "polite", style: VISUALLY_HIDDEN }, label)]
			}));
	};

	const weekNumberCell = (week) => {
		const number = weekNumberOf(week[0], weekStartsOn);

		return parts.WeekNumber({
			week: { weekNumber: number, days: week },
			"aria-label": labelOf("labelWeekNumber", () => `Week ${number}`, number),
			class: classes.week_number,
			scope: "row",
			role: "rowheader",
			children: [format("formatWeekNumber", number, () => (number < 10 ? `0${number}` : String(number)))]
		});
	};

	const weekRow = (week, month) => el("tr", { class: classes.week },
		own.showWeekNumber ? weekNumberCell(week) : null,
		...week.map((day) => dayCell(day, month)));

	const monthGrid = (month) => {
		const names = weekdayNames();
		const head = own.hideWeekdays ? null : el("thead", { "aria-hidden": "true" }, el("tr", { class: classes.weekdays },
			own.showWeekNumber ? el("th", { scope: "col", "aria-label": labelOf("labelWeekNumberHeader", () => "Week Number"), class: classes.week_number_header }) : null,
			...names.map((name) => el("th", {
				scope: "col",
				"aria-label": name.long,
				class: classes.weekday
			}, name.short))));

		return el("div", { class: classes.month },
			caption(month),
			parts.MonthGrid({
				role: "grid",
				"aria-multiselectable": mode === "single" ? null : "true",
				"aria-label": labelOf("labelGrid", () => captionText(month), month),
				class: classes.month_grid,
				children: [head, el("tbody", { class: classes.weeks || null }, ...monthWeeks(month, weekStartsOn, own.fixedWeeks).map((week) => weekRow(week, month)))]
			}));
	};

	// react-day-picker's Nav: a button with nowhere to go stays clickable but
	// leaves the Tab order and says so (aria-disabled, its Chevron disabled).
	const navButton = (delta, labelName, fallback, orientation, key) => el("button", {
		type: "button",
		"aria-label": () => labelOf(labelName, () => fallback, canGo(delta) ? addMonths(view.get(), delta) : undefined),
		"aria-disabled": () => (canGo(delta) ? null : "true"),
		tabindex: () => (canGo(delta) ? null : "-1"),
		class: cn(buttonVariants({ variant: own.buttonVariant || "ghost" }), classes[key]),
		onclick: () => go(delta)
	}, () => parts.Chevron({ orientation, disabled: canGo(delta) ? undefined : true }));

	const nav = () => (own.hideNavigation ? null : el("nav", { "aria-label": labelOf("labelNav", () => "Navigation bar"), class: classes.nav },
		navButton(-1, "labelPrevious", "Go to the Previous Month", "left", "button_previous"),
		navButton(1, "labelNext", "Go to the Next Month", "right", "button_next")));

	const months = el("div", { class: classes.months, onkeydown: onKeyDown },
		nav(),
		() => {
			const first = firstMonth();

			return untracked(() => Array.from({ length: count }, (_, i) => monthGrid(addMonths(first, i))));
		});

	root.append(months);

	return root;
};

/**
 * The day button. Calendar renders it for every day; a custom
 * `components.DayButton` can wrap it, passing the `day` and `modifiers` it got.
 *
 * @param {object} [props] Button props, plus react-day-picker's `day` and `modifiers`
 * @returns {HTMLButtonElement}
 */
export const CalendarDayButton = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "day", "modifiers", "locale"]);
	const flags = own.modifiers;
	const marks = flags ? {
		"data-day": own.day && own.day.date ? own.day.date.toLocaleDateString(own.locale) : null,
		"data-selected-single": () => String(Boolean(flags.selected && !flags.range_start && !flags.range_end && !flags.range_middle)),
		"data-range-start": () => String(Boolean(flags.range_start)),
		"data-range-end": () => String(Boolean(flags.range_end)),
		"data-range-middle": () => String(Boolean(flags.range_middle))
	} : {};

	return Button(Object.assign({ variant: "ghost", size: "icon" }, marks, rest, { class: cn(DAY_BUTTON, own.class) }), ...children);
};
