// Ported from ReUI's c-stepper-5 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Step 1"
}, {
	title: "Step 2"
}, {
	title: "Step 3"
}];
export default function Pattern() {
	return Stepper({
		class: "w-full max-w-md space-y-8",
		defaultValue: 2,
		indicators: {
			completed: lucideIcon("check", Check, {
				class: "size-3.5"
			}),
			loading: lucideIcon("loader-circle", LoaderCircle, {
				class: "size-3.5 animate-spin"
			})
		}
	}, StepperNav(steps.map((step, index) => StepperItem({
		step: index + 1,
		class: "relative flex-1 items-start"
	}, StepperTrigger({
		class: "flex flex-col gap-2.5"
	}, StepperIndicator(index + 1), StepperTitle(step.title)), steps.length > index + 1 && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-primary absolute inset-x-0 top-3 left-[calc(50%+0.875rem)] m-0 group-data-[orientation=horizontal]/stepper-nav:w-[calc(100%-2rem+0.225rem)] group-data-[orientation=horizontal]/stepper-nav:flex-none"
	})))), StepperPanel({
		class: "text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1,
		class: "flex items-center justify-center"
	}, "Step ", step.title, " content"))));
}
