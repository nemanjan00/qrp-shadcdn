// Ported from ReUI's c-stepper-3 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el } from "@nemanjan00/qrp";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [1, 2, 3];
export default function Pattern() {
	return Stepper({
		class: "w-full max-w-md",
		defaultValue: 2,
		indicators: {
			completed: lucideIcon("check", Check, {
				class: "size-3.5"
			}),
			loading: lucideIcon("loader-circle", LoaderCircle, {
				class: "size-3.5 animate-spin"
			})
		}
	}, StepperNav({
		class: "mb-5"
	}, steps.map(step => StepperItem({
		step: step,
		loading: step === 2
	}, StepperTrigger(StepperIndicator({
		class: "data-[state=active]:text-primary-foreground data-[state=active]:bg-primary data-[state=active]:border-primary data-[state=inactive]:border-muted size-5 border-2 data-[state=completed]:border-green-500 data-[state=completed]:bg-green-500 data-[state=completed]:text-white"
	}, el("span", {
		class: "bg-primary-foreground hidden size-1.5 rounded-full group-data-[state=active]/step:block"
	}))), steps.length > step && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-green-500"
	})))), StepperPanel({
		class: "text-sm"
	}, steps.map(step => StepperContent({
		class: "flex w-full items-center justify-center",
		value: step
	}, "Step ", step, " content"))));
}
