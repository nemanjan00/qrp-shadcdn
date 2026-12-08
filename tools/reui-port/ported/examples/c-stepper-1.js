// Ported from ReUI's c-stepper-1 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
const steps = [1, 2, 3, 4];
export default function Pattern() {
	return Stepper({
		defaultValue: 2,
		class: "w-full max-w-md space-y-8"
	}, StepperNav(steps.map(step => StepperItem({
		step: step
	}, StepperTrigger(StepperIndicator(step)), steps.length > step && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-primary"
	})))), StepperPanel({
		class: "text-sm"
	}, steps.map(step => StepperContent({
		value: step,
		class: "flex items-center justify-center"
	}, "Step ", step, " content"))));
}
