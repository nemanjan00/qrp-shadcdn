// Ported from ReUI's c-stepper-8 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Account",
	description: "Create your account"
}, {
	title: "Profile",
	description: "Set up your profile"
}, {
	title: "Complete",
	description: "Review and finish"
}];
export default function Pattern() {
	return Stepper({
		defaultValue: 2,
		indicators: {
			completed: lucideIcon("check", Check, {
				class: "size-3.5"
			}),
			loading: lucideIcon("loader-circle", LoaderCircle, {
				class: "size-3.5 animate-spin"
			})
		},
		class: "w-full max-w-md space-y-8"
	}, StepperNav(steps.map((step, index) => StepperItem({
		step: index + 1,
		class: "relative flex-1 items-start"
	}, StepperTrigger({
		class: "flex flex-col gap-2.5"
	}, StepperIndicator(index + 1), StepperTitle(step.title), StepperDescription(step.description)), steps.length > index + 1 && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-primary absolute inset-x-0 top-2.5 left-[calc(50%+0.875rem)] m-0 group-data-[orientation=horizontal]/stepper-nav:w-[calc(100%-2rem+0.225rem)] group-data-[orientation=horizontal]/stepper-nav:flex-none"
	})))), StepperPanel({
		class: "text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1,
		class: "flex items-center justify-center"
	}, step.title, " content"))));
}
