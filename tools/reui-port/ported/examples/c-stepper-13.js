// Ported from ReUI's c-stepper-13 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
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
	title: "Review",
	description: "Confirm your details"
}];
export default function Pattern() {
	return el("div", {
		class: "flex items-center justify-center"
	}, Stepper({
		class: "flex flex-col items-center justify-center gap-10",
		defaultValue: 2,
		orientation: "vertical",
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
		class: "relative items-start not-last:flex-1"
	}, StepperTrigger({
		class: "items-start gap-2.5 pb-12 last:pb-0"
	}, StepperIndicator({
		class: "data-[state=completed]:bg-success data-[state=completed]:text-white"
	}, index + 1), el("div", {
		class: "mt-0.5 text-left"
	}, StepperTitle(step.title), StepperDescription(step.description))), index < steps.length - 1 && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-success absolute inset-y-0 top-7 left-3 -order-1 m-0 -translate-x-1/2 group-data-[orientation=vertical]/stepper-nav:h-[calc(100%-2rem)]"
	})))), StepperPanel({
		class: "w-56 text-center text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1
	}, step.title, " content")))));
}
