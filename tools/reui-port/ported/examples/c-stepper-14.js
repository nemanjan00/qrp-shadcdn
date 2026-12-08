// Ported from ReUI's c-stepper-14 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [1, 2, 3];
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
	}, StepperNav(steps.map(step => StepperItem({
		step: step,
		loading: step === 2
	}, StepperTrigger(StepperIndicator({
		class: "data-[state=completed]:bg-success data-[state=completed]:text-white"
	}, step)), steps.length > step && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-success"
	})))), StepperPanel({
		class: "w-56 text-center text-sm"
	}, steps.map(step => StepperContent({
		value: step
	}, "Step ", step, " content")))));
}
