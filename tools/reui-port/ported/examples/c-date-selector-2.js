// Ported from ReUI's c-date-selector-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when, effect, untracked } from "@nemanjan00/qrp";
import { Button, Popover, PopoverContent, PopoverTrigger, Separator } from "@nemanjan00/qrp-shadcdn";
import { DateSelector, formatDateValue } from "@nemanjan00/qrp-shadcdn/reui";
import { Calendar } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
export default function Pattern() {
	const s = state({
		value: undefined,
		open: false,
		internalValue: undefined
	});
	const displayText = () => (s.value ? formatDateValue(s.value) : "") || "Select a date";

	// useEffect([open, value]): reopening starts from the applied value.
	effect(() => {
		const open = s.open;
		const value = s.value;
		untracked(() => {
			if (open) {
				s.internalValue = value;
			}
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
	}, PopoverTrigger(Button({
		variant: "outline",
		class: "w-56 justify-start"
	}, lucideIcon("calendar", Calendar, {}), displayText)), PopoverContent({
		class: "w-auto gap-3 p-0",
		align: "start",
		sideOffset: 4
	}, el("div", {
		class: "p-3"
	}, // The popup unmounts when closed: a fresh DateSelector per open.
	when(() => s.open, () => DateSelector({
		value: () => s.internalValue,
		onChange: value => {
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
