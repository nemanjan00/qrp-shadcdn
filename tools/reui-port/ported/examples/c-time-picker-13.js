// Ported from ReUI's c-time-picker-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Calendar, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@nemanjan00/qrp-shadcdn";
import { TimePicker, TimePickerColumns, TimePickerPanel } from "@nemanjan00/qrp-shadcdn/reui/time-picker";
/* Plain arrays rather than Intl or toLocale*, so the server and the browser
   always print the same summary. */
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/* Fixed dates, so the server and every visitor render the same month. */
const FIRST_MONTH = new Date(2026, 9, 1);
const SUGGESTED_DAY = new Date(2026, 9, 14);
export default function Pattern() {
	const s = state({
		date: SUGGESTED_DAY,
		time: "09:00",
		scheduled: null
	});
	const summary = () => `${WEEKDAYS[s.date.getDay()]}, ${MONTHS[s.date.getMonth()]} ${s.date.getDate()} at ${s.time}`;
	/* Derived, so changing the day or the time after scheduling reads as a
     new, unsaved choice again. */
	const isScheduled = () => s.scheduled === summary();
	return Card({
		class: "mx-auto w-fit max-w-full"
	}, CardHeader(CardTitle("Schedule a post"), CardDescription("Pick the day and the time it goes live.")), CardContent(el("div", {
		class: "flex flex-col items-center gap-4 sm:flex-row sm:items-start"
	}, Calendar({
		mode: "single",
		required: true,
		selected: () => s.date,
		onSelect: value => {
			s.date = value;
		},
		defaultMonth: FIRST_MONTH
	}), el("div", {
		class: "flex justify-center self-stretch max-sm:border-t max-sm:pt-4 sm:border-s sm:ps-4"
	}, TimePicker({
		"aria-label": "Publish time",
		value: () => s.time,
		onValueChange: next => {
			/* No footer means no Clear, so `next` is never null here. */
			if (next) s.time = next;
		},
		minuteStep: 15
	}, TimePickerPanel({
		class: "[--time-picker-rows:7]"
	}, TimePickerColumns()))))), CardFooter(el("p", {
		role: "status",
		class: "me-3 min-w-0 flex-1 text-sm"
	}, () => isScheduled() && el("span", {
		class: "text-muted-foreground"
	}, "Scheduled for "), el("span", {
		class: "font-medium tabular-nums"
	}, summary)), Button({
		onclick: () => s.scheduled = summary()
	}, "Schedule")));
}
