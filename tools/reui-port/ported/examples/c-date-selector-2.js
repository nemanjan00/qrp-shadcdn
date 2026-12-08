// Ported from ReUI's c-date-selector-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, list, effect, untracked } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger, Separator } from "@nemanjan00/qrp-shadcdn";
import { DateSelector, formatDateValue } from "@nemanjan00/qrp-shadcdn/reui/date-selector";
import { Calendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		value: undefined,
		open: false,
		internalValue: undefined,
		// Bumped on every open: the popup's DateSelector is rebuilt per open,
		// as React remounts the content.
		session: 0
	});
	const displayText = () => (s.value ? formatDateValue(s.value) : "") || "Select a date";

	// useEffect([open, value]): reopening starts from the applied value.
	// Created before the Popover, so a new session is built before the
	// popup moves focus into it.
	let wasOpen = false;
	effect(() => {
		const open = s.open;
		const value = s.value;
		untracked(() => {
			if (open) {
				s.internalValue = value;
			}
			if (open && !wasOpen) {
				s.session += 1;
			}
			wasOpen = open;
		});
	});

	const handleApply = () => {
		s.value = s.internalValue;
		s.open = false;
	};
	const handleCancel = () => {
		s.internalValue = s.value;
		s.open = false;
	};
	return Popover({
		open: [s, "open"]
	}, PopoverTrigger({
		"data-slot": "popover-trigger"
	}, Button({
		variant: "outline",
		class: "w-56 justify-start"
	}, lucideIcon("calendar", Calendar, {}), displayText)), PopoverContent({
		class: "w-auto gap-3 p-0",
		align: "start",
		sideOffset: 4
	}, el("div", {
		class: "p-3"
	}, // Kept through the close (focus returns to the trigger from inside it).
	list(() => [s.session], session => session, () => DateSelector({
		value: () => s.internalValue,
		onValueChange: value => {
			s.internalValue = value;
		},
		allowRange: true,
		label: "Due date",
		inputHint: "Try: 2025, Q4, 05/10/2025"
	}))), Separator({
		class: "p-0"
	}), el("div", {
		class: "flex justify-end gap-2 p-3 pt-0"
	}, Button({
		variant: "outline",
		onclick: handleCancel
	}, "Cancel"), Button({
		onclick: handleApply
	}, "Apply"))));
}
