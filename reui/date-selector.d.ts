/** DateSelector — a date filter by operator and period (ReUI, MIT, Keenthemes). Needs `date-fns`. */

import type { BaseProps, Controllable, MaybeThunk } from "../index.js";

export type DateSelectorPeriodType = "day" | "month" | "quarter" | "half-year" | "year";
export type DateSelectorFilterType = "is" | "before" | "after" | "between";

export interface DateSelectorI18nConfig {
	selectDate: string;
	apply: string;
	cancel: string;
	clear: string;
	today: string;
	filterTypes: { is: string; before: string; after: string; between: string };
	periodTypes: { day: string; month: string; quarter: string; halfYear: string; year: string };
	months: string[];
	monthsShort: string[];
	quarters: string[];
	halfYears: string[];
	weekdays: string[];
	weekdaysShort: string[];
	placeholder: string;
	rangePlaceholder: string;
}

export interface DateSelectorRangePoint {
	year: number;
	value: number;
}

export interface DateSelectorValue {
	period: DateSelectorPeriodType;
	operator: DateSelectorFilterType;
	startDate?: Date;
	endDate?: Date;
	year?: number;
	month?: number;
	quarter?: number;
	halfYear?: number;
	rangeStart?: DateSelectorRangePoint;
	rangeEnd?: DateSelectorRangePoint;
}

export const DEFAULT_DATE_SELECTOR_I18N: DateSelectorI18nConfig;

/** A value as text ("05/10/2025", "May 2025", "Q4 2025 - Q1 2026", "2025"…). */
export function formatDateValue(value: DateSelectorValue, i18n?: DateSelectorI18nConfig, dayDateFormat?: string): string;

export interface DateSelectorOptions {
	value?: DateSelectorValue | (() => DateSelectorValue | undefined);
	/** Called once on mount and after every change. */
	onValueChange?: (value: DateSelectorValue) => void;
	/** ReUI's name for onValueChange (both are called). */
	onChange?: (value: DateSelectorValue) => void;
	defaultPeriodType?: DateSelectorPeriodType;
	defaultFilterType?: DateSelectorFilterType;
	presetMode?: DateSelectorFilterType;
	allowRange?: boolean;
	yearRange?: number;
	baseYear?: number;
	minYear?: number;
	maxYear?: number;
	periodTypes?: DateSelectorPeriodType[];
}

export interface DateSelectorStore {
	state: {
		periodType: DateSelectorPeriodType;
		filterType: DateSelectorFilterType;
		selectedDate?: Date;
		selectedEndDate?: Date;
		calendarMonth: Date;
		selectedYear?: number;
		selectedMonth?: number;
		selectedQuarter?: number;
		selectedHalfYear?: number;
		rangeStart?: DateSelectorRangePoint;
		rangeEnd?: DateSelectorRangePoint;
		hoverDate?: Date;
	};
	allowRange: boolean;
	years(): number[];
	currentValue(): DateSelectorValue;
	isRanging(): boolean;
	setPeriodType(type: DateSelectorPeriodType): void;
	setFilterType(type: DateSelectorFilterType): void;
	clearSelection(): void;
	handleDayClick(day: Date): void;
	handlePeriodSelect(year: number, value: number): void;
	handleYearSelect(year: number): void;
	isInRange(year: number, value: number): boolean;
	isYearInRange(year: number): boolean;
}

/** The selection model behind DateSelector (ReUI's `useDateSelector`). */
export function createDateSelector(options?: DateSelectorOptions): DateSelectorStore;

export interface DateSelectorProps extends BaseProps {
	/** The value: plain, thunk, or `[state, key]` (written on change). */
	value?: Controllable<DateSelectorValue | undefined>;
	/** The initial value when `value` is not given. */
	defaultValue?: DateSelectorValue;
	/** Called once on mount and after every change. */
	onValueChange?: (value: DateSelectorValue) => void;
	/** ReUI's name for onValueChange (both are called). */
	onChange?: (value: DateSelectorValue) => void;
	/** Offer "between". Default true. */
	allowRange?: boolean;
	periodTypes?: DateSelectorPeriodType[];
	defaultPeriodType?: DateSelectorPeriodType;
	defaultFilterType?: DateSelectorFilterType;
	/** A fixed operator; the toggle is disabled. */
	presetMode?: DateSelectorFilterType;
	/** The text field. Default true. */
	showInput?: boolean;
	/** Two calendar months on wide screens. Default true. */
	showTwoMonths?: boolean;
	label?: string;
	yearRange?: number;
	baseYear?: number;
	/** First listed year. Default 2015. */
	minYear?: number;
	/** Last listed year. Default 2026. */
	maxYear?: number;
	i18n?: MaybeThunk<Partial<DateSelectorI18nConfig>>;
	/** Makes the field editable ("2025", "Q4", "05/10/2025"); its placeholder while focused. */
	inputHint?: string;
	dayDateFormat?: MaybeThunk<string>;
	dayDateFormats?: string[];
	weekStartsOn?: MaybeThunk<0 | 1 | 2 | 3 | 4 | 5 | 6>;
}

export function DateSelector(props?: DateSelectorProps): HTMLElement;
