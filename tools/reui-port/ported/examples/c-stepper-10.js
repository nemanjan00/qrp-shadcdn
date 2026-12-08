// Ported from ReUI's c-stepper-10 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Step 1",
	description: "Description"
}, {
	title: "Step 2",
	description: "Description"
}, {
	title: "Step 3",
	description: "Description"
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
		class: "w-full max-w-lg space-y-8"
	}, StepperNav(steps.map((step, index) => StepperItem({
		step: index + 1,
		class: "relative"
	}, StepperTrigger({
		class: "flex justify-start gap-1.5"
	}, StepperIndicator(index + 1), el("div", {
		class: "flex flex-col items-start gap-0.5"
	}, StepperTitle(step.title), StepperDescription(step.description))), steps.length > index + 1 && StepperSeparator({
		class: "md:mx-2.5"
	})))), StepperPanel({
		class: "text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1,
		class: "flex items-center justify-center"
	}, step.title, " content"))));
}
