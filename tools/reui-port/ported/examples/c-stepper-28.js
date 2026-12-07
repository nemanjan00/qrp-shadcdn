// Ported from ReUI's c-stepper-28 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { ChevronRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// React's useId: an id unique to each rendered instance.
let ids = 0;
const useId = () => `c-stepper-28-${++ids}`;
const steps = [{
	title: "Registration",
	summary: "Create your employee login and confirm your contact details."
}, {
	title: "Paperwork",
	summary: "Sign your contract, tax forms and direct deposit details."
}, {
	title: "Store Tour",
	summary: "Walk the floor, stockroom and break room with your manager."
}, {
	title: "Job Training",
	summary: "Learn the register, returns and opening routine with a mentor."
}, {
	title: "First Shift",
	summary: "Saturday from 9:00 AM to 3:00 PM, paired with your mentor."
}];
export default function Pattern() {
	const s = state({
		current: 4
	});
	const labelId = useId();
	const prevRef = { current: null };
	const nextRef = { current: null };
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > steps.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to its partner.
		if (step === 1) nextRef.current?.focus();
		if (step > steps.length) prevRef.current?.focus();
	}
	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		class: "@container max-w-200",
		"aria-labelledby": labelId
	}, el("div", {
		class: "mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3"
	}, el("p", {
		id: labelId,
		class: "text-sm font-medium"
	}, "Onboarding"), StepperNav({
		class: "order-last flex-wrap gap-y-2.5 @3xl:order-none @3xl:flex-1 @3xl:justify-center"
	}, steps.map((item, index) => {
		const step = index + 1;

		// The primitive grows every item but the last; these stay packed.
		return StepperItem({
			step: step,
			class: "not-last:flex-none"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "-mx-1.5 -my-1.25 px-1.5 py-1.25"
		}, StepperTitle({
			class: "text-muted-foreground data-[state=active]:text-foreground whitespace-nowrap"
		}, item.title), () => step < s.current && el("span", {
			class: "sr-only"
		}, ", completed")), step < steps.length && lucideIcon("chevron-right", ChevronRight, {
			class: "text-ring/50 group-data-[state=completed]/step:text-ring mx-1.5 size-3.5 rtl:rotate-180",
			"aria-hidden": "true"
		}));
	})), el("p", {
		class: "text-muted-foreground flex gap-1.5 text-xs whitespace-nowrap tabular-nums"
	}, el("span", {}, "Step"), el("span", {}, el("span", {
		class: "text-foreground"
	}, () => Math.min(s.current, steps.length)), " ", el("span", {
		"aria-hidden": "true"
	}, "/"), el("span", {
		class: "sr-only"
	}, "of"), " ", steps.length))), el("div", {
		"aria-hidden": "true",
		class: "flex h-1 gap-1"
	}, steps.map((item, index) => el("span", {
		class: () => cn("flex-1 rounded-full", index < s.current ? "bg-foreground" : "bg-ring/20")
	}))), StepperPanel({
		class: "mt-6 text-center"
	}, steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, item.summary))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Onboarding complete"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "All ", steps.length, " steps are done, welcome to the team.")), el("div", {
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
