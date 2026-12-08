// Ported from ReUI's c-number-field-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
// react-hook-form + zod become a qrp state and a validate function; sonner is
// qrp-shadcdn's toast. Like `mode: "onChange"`, errors appear after the first
// change and clear on reset.
import { el, state, when } from "@nemanjan00/qrp";
import { Alert, AlertDescription, Button, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet, toast } from "@nemanjan00/qrp-shadcdn";
import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput } from "@nemanjan00/qrp-shadcdn/reui/number-field";
import { CircleAlert } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

const DEFAULT_AMOUNT = 5;

const validate = (amount) => {
	if(typeof amount !== "number") {
		return "Amount must be a number.";
	}

	if(amount < 10) {
		return "Amount must be at least 10.";
	}

	if(amount > 100) {
		return "Amount must be at most 100.";
	}

	return null;
};

export default function Pattern() {
	const form = state({ amount: DEFAULT_AMOUNT, error: null });

	const reset = () => {
		form.amount = DEFAULT_AMOUNT;
		form.error = null;
	};

	const onSubmit = (event) => {
		event.preventDefault();
		form.error = validate(form.amount);

		if(form.error) {
			return;
		}

		const amount = form.amount;

		toast.success("Form submitted", {
			description: Alert({
				variant: "default"
			}, lucideIcon("circle-alert", CircleAlert, {}), AlertDescription("Your form has successfully submitted with amount: ", amount))
		});
		reset();
	};

	return el("div", {
		class: "w-full max-w-68"
	}, el("form", {
		onsubmit: onSubmit
	}, FieldGroup(FieldSet(FieldGroup(Field({
		"data-invalid": () => String(Boolean(form.error))
	}, FieldLabel({
		for: "number-field-amount"
	}, "Amount"), NumberField({
		id: "number-field-amount",
		value: () => form.amount,
		onValueChange: (value) => {
			form.amount = value;
			form.error = validate(value);
		},
		min: 0,
		max: 100
	}, NumberFieldGroup({
		"aria-invalid": () => String(Boolean(form.error))
	}, NumberFieldDecrement(), NumberFieldInput(), NumberFieldIncrement())), FieldDescription("Enter an amount between 10 and 100."), when(() => form.error, () => FieldError(() => form.error))))), Field({
		orientation: "horizontal"
	}, Button({
		variant: "outline",
		type: "button",
		onclick: reset,
		class: "flex-1"
	}, "Cancel"), Button({
		type: "submit",
		class: "flex-1"
	}, "Submit")))));
}
