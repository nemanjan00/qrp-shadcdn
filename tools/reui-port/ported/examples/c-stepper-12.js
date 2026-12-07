// Ported from ReUI's c-stepper-12 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { ArrowLeft } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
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
	}, StepperTrigger({
		class: "w-full flex-col items-start gap-2"
	}, StepperIndicator({
		class: "bg-border h-2 w-full rounded-none!"
	}, el("span", {
		class: "sr-only"
	}, step)))))), el("div", {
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
