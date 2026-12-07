// Ported from ReUI's c-stepper-4 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
const steps = [1, 2, 3, 4];
export default function Pattern() {
	const s = state({
		currentStep: 2
	});
	return Stepper({
		value: () => s.currentStep,
		onValueChange: value => {
			s.currentStep = value;
		},
		class: "w-full max-w-md space-y-8"
	}, StepperNav(steps.map(step => StepperItem({
		step: step
	}, StepperTrigger(StepperIndicator({
		class: "data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=completed]:bg-green-500 data-[state=completed]:text-white data-[state=inactive]:text-gray-500"
	}, step)), steps.length > step && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-green-500"
	})))), StepperPanel({
		class: "text-sm"
	}, steps.map(step => StepperContent({
		class: "flex w-full items-center justify-center",
		value: step
	}, "Step ", step, " content"))), el("div", {
		class: "flex items-center justify-between gap-2.5"
	}, Button({
		variant: "outline",
		onclick: () => s.currentStep = (prev => prev - 1)(s.currentStep),
		disabled: () => s.currentStep === 1
	}, "Previous"), Button({
		variant: "outline",
		onclick: () => s.currentStep = (prev => prev + 1)(s.currentStep),
		disabled: () => s.currentStep === steps.length
	}, "Next")));
}
