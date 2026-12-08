// Ported from ReUI's c-combobox-25 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, untracked } from "@nemanjan00/qrp";
import { Button, Calendar, Combobox, ComboboxContent, ComboboxItem, ComboboxList, ComboboxSeparator, ComboboxTrigger, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, Field, cn } from "@nemanjan00/qrp-shadcdn";
import { Calendar as LucideCalendar, CalendarSearch as LucideCalendarSearch } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
import { addDays, addMonths, addWeeks, endOfMonth, endOfWeek, format, isSameDay, startOfDay } from "date-fns";
const noDateOption = {
	type: "none",
	id: "no-date",
	label: "No date",
	searchText: "No date clear date remove date empty"
};
const customDateOption = {
	type: "custom",
	id: "custom-date",
	label: "Custom date...",
	searchText: "Custom date custom day calendar picker choose a date manual date"
};
function CalendarGlyph({
	class: className
}) {
	return lucideIcon("calendar", LucideCalendar, {
		class: cn("size-4 shrink-0", className)
	});
}
function CalendarSearchGlyph({
	class: className
}) {
	return lucideIcon("calendar-search", LucideCalendarSearch, {
		class: cn("size-4 shrink-0", className)
	});
}
function DateTriggerLabel({
	value,
	placeholder
}) {
	if (!value) {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, CalendarGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "text-muted-foreground truncate"
		}, placeholder));
	}
	const displayLabel = value.type === "custom" ? format(value.date, "MMM d") : value.label;
	return el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, CalendarGlyph({
		class: "text-muted-foreground"
	}), el("span", {
		class: "truncate"
	}, displayLabel));
}
function DateOptionRow({
	option
}) {
	if (option.type === "none") {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, CalendarGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, option.label));
	}
	if (option.type === "custom") {
		return el("span", {
			class: "flex min-w-0 items-center gap-2"
		}, CalendarSearchGlyph({
			class: "text-muted-foreground"
		}), el("span", {
			class: "truncate"
		}, option.label));
	}
	return el("span", {
		class: "flex w-full min-w-0 items-center justify-between gap-3"
	}, el("span", {
		class: "flex min-w-0 items-center gap-2"
	}, CalendarGlyph({
		class: "text-muted-foreground"
	}), el("span", {
		class: "truncate"
	}, option.label)), el("span", {
		class: "text-muted-foreground shrink-0 text-[13px] tabular-nums"
	}, format(option.date, "dd/MM/yyyy")));
}
function getUpcomingWeekEnd(today) {
	const weekEnd = endOfWeek(today, {
		weekStartsOn: 1
	});
	return isSameDay(today, weekEnd) ? addWeeks(weekEnd, 1) : weekEnd;
}
function getUpcomingMonthEnd(today) {
	const monthEnd = endOfMonth(today);
	return isSameDay(today, monthEnd) ? endOfMonth(addMonths(today, 1)) : monthEnd;
}
/**
 * @param {object} props
 * @param {Function} props.value () => the selected date option (or null)
 * @param {Function} props.onValueChange (option) => void
 */
function DateSelectionCombobox({
	value,
	onValueChange
}) {
	const today = startOfDay(new Date());
	const s = state({
		pickerOpen: false,
		draftDate: untracked(value)?.date ?? addDays(today, 1)
	});
	const presetOptions = [{
		type: "preset",
		id: "tomorrow",
		label: "Tomorrow",
		date: addDays(today, 1),
		searchText: "Tomorrow next day due date"
	}, {
		type: "preset",
		id: "end-of-week",
		label: "End of week",
		date: getUpcomingWeekEnd(today),
		searchText: "End of week Sunday week close target"
	}, {
		type: "preset",
		id: "in-one-week",
		label: "In one week",
		date: addWeeks(today, 1),
		searchText: "In one week next week seven days target"
	}, {
		type: "preset",
		id: "end-of-month",
		label: "End of month",
		date: getUpcomingMonthEnd(today),
		searchText: "End of month month close month end target"
	}, {
		type: "preset",
		id: "in-one-month",
		label: "In one month",
		date: addMonths(today, 1),
		searchText: "In one month next month thirty days target"
	}];
	const dateOptions = [noDateOption, ...presetOptions, customDateOption];
	const activePreset = () => {
		const current = value();

		if (current?.type === "preset") {
			return presetOptions.find(option => option.id === current.id) ?? null;
		}

		return current ? null : noDateOption;
	};

	// Opening the picker starts from the current date (or tomorrow).
	effect(() => {
		if (!s.pickerOpen) {
			return;
		}

		const current = value();

		untracked(() => {
			s.draftDate = current?.date ?? addDays(today, 1);
		});
	});

	function handleOptionChange(nextValue) {
		if (!nextValue) {
			return;
		}
		if (nextValue.type === "none") {
			onValueChange(null);
			return;
		}
		if (nextValue.type === "custom") {
			requestAnimationFrame(() => {
				s.pickerOpen = true;
			});
			return;
		}
		onValueChange({
			type: "preset",
			id: nextValue.id,
			label: nextValue.label,
			date: nextValue.date
		});
	}
	function handleConfirmCustomDate() {
		if (!s.draftDate) {
			return;
		}
		onValueChange({
			type: "custom",
			label: format(s.draftDate, "MMM d"),
			date: s.draftDate
		});
		s.pickerOpen = false;
	}
	return [Combobox({
		items: dateOptions,
		value: activePreset,
		onValueChange: handleOptionChange,
		itemToStringValue: item => item.searchText,
		autoHighlight: true
	}, ComboboxTrigger({
		render: Button({
			type: "button",
			variant: "outline",
			class: "w-full justify-between font-normal"
		})
	}, () => DateTriggerLabel({
		value: value(),
		placeholder: "Set start"
	})), ComboboxContent({
		class: "max-w-(--anchor-width) min-w-(--anchor-width)"
	}, ComboboxList(ComboboxItem({
		value: noDateOption
	}, DateOptionRow({
		option: noDateOption
	})), ComboboxSeparator(), presetOptions.map(option => ComboboxItem({
		value: option
	}, DateOptionRow({
		option: option
	}))), ComboboxSeparator(), ComboboxItem({
		value: customDateOption
	}, DateOptionRow({
		option: customDateOption
	}))))), Dialog({
		open: [s, "pickerOpen"]
	}, DialogContent({
		class: "flex w-auto max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden sm:max-w-none"
	}, DialogHeader(DialogTitle("Pick a date")), el("div", {
		class: "py-3"
	}, Calendar({
		mode: "single",
		selected: [s, "draftDate"],
		defaultMonth: untracked(() => s.draftDate) ?? today,
		numberOfMonths: 2,
		pagedNavigation: true,
		showOutsideDays: false
	})), DialogFooter(DialogClose({
		asChild: true
	}, Button({
		variant: "outline",
		size: "sm"
	}, "Dismiss")), Button({
		size: "sm",
		onclick: handleConfirmCustomDate,
		disabled: () => !s.draftDate
	}, "Confirm"))))];
}
export default function Pattern() {
	const s = state({
		startDate: null
	});
	return Field({
		class: "max-w-xs"
	}, DateSelectionCombobox({
		value: () => s.startDate,
		onValueChange: value => {
			s.startDate = value;
		}
	}));
}
