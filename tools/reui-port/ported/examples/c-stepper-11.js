// Ported from ReUI's c-stepper-11 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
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
		class: "w-full max-w-lg space-y-8"
	}, StepperNav({
		class: "mb-10 gap-5"
	}, steps.map((step, index) => StepperItem({
		step: index + 1,
		class: "relative flex-1 items-start"
	}, StepperTrigger({
		class: "flex grow flex-col items-start justify-center gap-3.5"
	}, StepperIndicator({
		class: "bg-border data-[state=active]:bg-primary data-[state=completed]:bg-primary h-1 w-full rounded-full"
	}, el("span", {
		class: "sr-only"
	}, index + 1)), StepperTitle({
		class: "group-data-[state=inactive]/step:text-muted-foreground text-start font-semibold"
	}, step.title))))), StepperPanel({
		class: "text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1,
		class: "flex items-center justify-center"
	}, step.title, " content"))));
}
