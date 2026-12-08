// Ported from ReUI's c-stepper-15 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Account"
}, {
	title: "Profile"
}, {
	title: "Review"
}];
export default function Pattern() {
	const s = state({
		current: 2
	});
	const refs = {};
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > steps.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to its partner.
		if (step === 1) refs.next.focus();
		if (step > steps.length) refs.prev.focus();
	}
	return el("div", {
		class: "flex items-center justify-center"
	}, Stepper({
		class: "flex flex-col items-center justify-center gap-10",
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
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
		tabIndex: () => (allDone() && index === steps.length - 1 ? 0 : undefined),
		class: "items-start gap-2.5 pb-12 last:pb-0"
	}, StepperIndicator({
		class: "data-[state=completed]:bg-success data-[state=completed]:text-white"
	}, index + 1), el("div", {
		class: "mt-0.5 text-left"
	}, StepperTitle(step.title))), index < steps.length - 1 && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-success absolute inset-y-0 top-7 left-3 -order-1 m-0 -translate-x-1/2 group-data-[orientation=vertical]/stepper-nav:h-[calc(100%-2rem)]"
	})))), StepperPanel({
		class: "w-56 text-center text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1
	}, step.title, " content")), StepperContent({
		value: steps.length + 1
	}, "All steps complete"), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, refs.prev = Button({
		variant: "outline",
		size: "sm",
		disabled: () => s.current === 1,
		onclick: () => goTo(s.current - 1)
	}, "Previous"), refs.next = Button({
		variant: "outline",
		size: "sm",
		disabled: allDone,
		onclick: () => goTo(s.current + 1)
	}, "Next")))));
}
