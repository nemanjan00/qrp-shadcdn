// Ported from ReUI's c-stepper-25 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const phases = [{
	title: "Choose Resolution",
	summary: "Compare a refund, a replacement and store credit for order #4821."
}, {
	title: "Execute Resolution",
	summary: "Issue the $129.00 refund to the original payment method."
}, {
	title: "Verify Outcome",
	summary: "Confirm the bank has settled the refund with the customer."
}, {
	title: "Resolution Summary",
	summary: "Review every action taken, then close the case."
}];

// pathLength counts the ring as 28 units, so the 3:1 dash pattern closes in
// seven even dashes instead of leaving a stub at the seam.
function Pending({
	current = false
} = {}) {
	return el("span", {
		class: cn("flex size-4 rounded-full", current ? "bg-blue-500 text-white" : "bg-ring/20 text-ring")
	}, el("svg", {
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		class: cn("size-4", current && "motion-safe:animate-spin")
	}, el("circle", {
		cx: "8",
		cy: "8",
		r: "4.5",
		stroke: "currentColor",
		"stroke-width": "1.6",
		"stroke-dasharray": "3 1",
		pathLength: 28
	})));
}

// The 22px indicator is a disc of the page surface and the 16px dot inside
// it carries the state, so a 3px ring cuts the dot out of the track. The
// design draws the 10px check with a 1.4px line: 3.36 on a 24-unit grid.
const indicators = {
	completed: el("span", {
		class: "bg-ring/20 text-ring flex size-4 items-center justify-center rounded-full"
	}, lucideIcon("check", Check, {
		"stroke-width": 3.36,
		class: "size-2.5",
		"aria-hidden": "true"
	})),
	inactive: Pending(),
	loading: Pending({
		current: true
	})
};
export default function Pattern() {
	const s = state({
		current: 3
	});
	const prevRef = { current: null };
	const nextRef = { current: null };
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > phases.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to its partner.
		if (step === 1) nextRef.current?.focus();
		if (step > phases.length) prevRef.current?.focus();
	}
	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		indicators: indicators,
		class: "@container max-w-200",
		"aria-label": "Resolution phases"
	}, StepperNav(phases.map((phase, index) => {
		const step = index + 1;

		// The primitive shows loading on the active phase only, so every
		// phase carries the flag and the spinner follows the selection.
		return StepperItem({
			step: step,
			loading: true,
			class: "relative min-w-0 flex-1 items-stretch"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === phases.length ? 0 : undefined),
			class: "w-full flex-col gap-4"
		}, el("span", {
			class: "flex flex-col items-center gap-1 px-1.75 text-center @max-lg:sr-only"
		}, el("span", {
			class: "text-muted-foreground text-xs font-medium whitespace-nowrap uppercase"
		}, "Phase ", step), StepperTitle({
			class: "data-[state=active]:font-semibold"
		}, phase.title), () => step < s.current && el("span", {
			class: "sr-only"
		}, ", completed")), el("span", {
			class: "bg-ring/20 mt-auto mb-2.25 flex h-1 w-full group-first/step:rounded-s-full group-last/step:rounded-e-full"
		}, el("span", {
			class: "flex flex-1 items-center justify-center rounded-full group-data-[state=active]/step:bg-blue-500"
		}, StepperIndicator({
			class: "bg-background data-[state=active]:bg-background data-[state=completed]:bg-background size-5.5"
		})))), step < phases.length && StepperSeparator({
			class: "bg-ring/20 pointer-events-none absolute end-0 top-0 bottom-7.25 m-0 my-auto w-[1.2px] translate-x-1/2 rotate-45 group-data-[orientation=horizontal]/stepper-nav:h-4.5 @max-lg:hidden rtl:-translate-x-1/2"
		}));
	})), StepperPanel({
		class: "mt-6 text-center"
	}, phases.map((phase, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, phase.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, phase.summary))), StepperContent({
		value: phases.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Case closed"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "The refund is settled and every action reviewed.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: () => s.current === 1,
		onclick: () => goTo(s.current - 1)
	}, "Previous"), nextRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: allDone,
		onclick: () => goTo(s.current + 1)
	}, "Next"))));
}
