// Ported from ReUI's c-stepper-6 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "User Details"
}, {
	title: "Payment Info"
}, {
	title: "Auth OTP"
}, {
	title: "Preview Form"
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
	}, StepperNav({
		class: "gap-3"
	}, steps.map((step, index) => StepperItem({
		step: index + 1,
		class: "relative flex-1 items-start"
	}, StepperTrigger({
		class: "flex grow flex-col items-start justify-center gap-3"
	}, StepperIndicator(index + 1), StepperTitle({
		class: "group-data-[state=inactive]/step:text-muted-foreground text-start font-semibold"
	}, step.title))))), StepperPanel({
		class: "text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1,
		class: "flex items-center justify-center"
	}, step.title, " content"))));
}
