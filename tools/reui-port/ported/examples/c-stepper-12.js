// Ported from ReUI's c-stepper-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { ArrowLeft } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// ReUI wraps the indicator in <StepperTrigger asChild>; Radix's Slot hands
// the trigger's props to StepperIndicator, which drops them, so the reference
// renders a bare indicator with no tab. Slot still joins the trigger's classes
// ahead of the indicator's, so the port draws the indicator alone with both.
const TRIGGER_CLASS = "focus-visible:border-ring focus-visible:ring-ring/50 inline-flex cursor-pointer items-center outline-none focus-visible:z-10 focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-60 gap-2.5 rounded-full";
const steps = [1, 2, 3, 4];
export default function Pattern() {
	const s = state({
		currentStep: 1
	});
	return el("div", {
		class: "w-full max-w-md"
	}, Stepper({
		value: () => s.currentStep,
		onValueChange: value => {
			s.currentStep = value;
		}
	}, StepperNav(steps.map(step => StepperItem({
		step: step,
		class: "first:rounded-s-full last:rounded-e-full flex-1 overflow-hidden transition-all duration-300"
	}, StepperIndicator({
		class: TRIGGER_CLASS + " w-full flex-col items-start gap-2 bg-border h-2 w-full rounded-none!"
	}, el("span", {
		class: "sr-only"
	}, step))))), el("div", {
		class: "flex items-center justify-between gap-2.5 py-1"
	}, Button({
		variant: "link",
		onclick: () => s.currentStep = (prev => prev - 1)(s.currentStep),
		class: () => cn("px-0", s.currentStep === 1 && "pointer-events-none opacity-0")
	}, lucideIcon("arrow-left", ArrowLeft, {
		class: "size-4"
	}), "Back"), el("div", {
		class: "text-sm font-medium"
	}, el("span", {
		class: "text-foreground"
	}, () => s.currentStep), " ", el("span", {
		class: "text-muted-foreground/60"
	}, "/ ", steps.length))), StepperPanel({
		class: "py-6 text-sm"
	}, steps.map(step => StepperContent({
		class: "flex w-full items-center justify-center",
		value: step
	}, "Step ", step, " content"))), el("div", {
		class: "flex items-center justify-end gap-2.5"
	}, Button({
		variant: "outline",
		onclick: () => s.currentStep = (prev => prev + 1)(s.currentStep),
		disabled: () => s.currentStep === steps.length
	}, "Next"))));
}
