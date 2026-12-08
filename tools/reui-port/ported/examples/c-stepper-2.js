// Ported from ReUI's c-stepper-2 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
const steps = [1, 2, 3, 4];
export default function Pattern() {
	return Stepper({
		defaultValue: 2,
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
	}, "Step ", step, " content"))));
}
