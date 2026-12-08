// Ported from ReUI's c-date-selector-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { state, when, effect, untracked } from "@nemanjan00/qrp";
import { Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@nemanjan00/qrp-shadcdn";
import { DateSelector, formatDateValue } from "@nemanjan00/qrp-shadcdn/reui/date-selector";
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
		if (s.internalValue) {
			s.value = s.internalValue;
		}
		s.open = false;
	};
	return Dialog({
		open: [s, "open"]
	}, DialogTrigger({
		"data-slot": "dialog-trigger"
	}, Button({
		variant: "outline",
		class: "w-56 justify-start"
	}, lucideIcon("calendar", Calendar, {}), displayText)), DialogContent({
		class: "sm:max-w-lg",
		showCloseButton: false
	}, DialogHeader(DialogTitle("Select Due Date")),
	// The popup unmounts when closed: a fresh DateSelector per open.
	when(() => s.open, () => DateSelector({
		value: () => s.internalValue,
		onValueChange: value => {
			s.internalValue = value;
		},
		showInput: true
	})), DialogFooter(DialogClose({
		"data-slot": "dialog-close"
	}, Button({
		variant: "outline"
	}, "Cancel")), Button({
		onclick: handleApply
	}, "Apply"))));
}
