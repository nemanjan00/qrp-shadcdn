// Ported from ReUI's c-stepper-7 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { BookUser, Check, CreditCard, LoaderCircle, Lock } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "User Details",
	icon: lucideIcon("book-user", BookUser, {
		class: "size-4"
	})
}, {
	title: "Payment Info",
	icon: lucideIcon("credit-card", CreditCard, {
		class: "size-4"
	})
}, {
	title: "Auth OTP",
	icon: lucideIcon("lock", Lock, {
		class: "size-4"
	})
}];
export default function Pattern() {
	const s = state({
		currentStep: 2
	});
	return Stepper({
		value: () => s.currentStep,
		onValueChange: value => {
			s.currentStep = value;
		},
		indicators: {
			completed: lucideIcon("check", Check, {
				class: "size-3.5"
			}),
			loading: lucideIcon("loader-circle", LoaderCircle, {
				class: "size-3.5 animate-spin"
			})
		},
		class: "w-full max-w-xl space-y-8"
	}, StepperNav({
		class: "gap-3"
	}, steps.map((step, index) => StepperItem({
		step: index + 1,
		class: "relative flex-1 items-start"
	}, StepperTrigger({
		class: "flex grow flex-col items-start justify-center gap-2.5"
	}, StepperIndicator({
		class: "data-[state=inactive]:border-border data-[state=inactive]:text-muted-foreground data-[state=completed]:bg-success size-8 border-2 data-[state=completed]:text-white data-[state=inactive]:bg-transparent"
	}, step.icon), el("div", {
		class: "flex flex-col items-start gap-1"
	}, el("div", {
		class: "text-muted-foreground text-[10px] font-semibold uppercase"
	}, "Step ", index + 1), StepperTitle({
		class: "group-data-[state=inactive]/step:text-muted-foreground text-start text-base font-semibold"
	}, step.title), el("div", {}, Badge({
		size: "sm",
		variant: "primary-light",
		class: "hidden group-data-[state=active]/step:inline-flex"
	}, "In Progress"), Badge({
		variant: "success-light",
		size: "sm",
		class: "hidden group-data-[state=completed]/step:inline-flex"
	}, "Completed"), Badge({
		variant: "secondary",
		size: "sm",
		class: "text-muted-foreground hidden group-data-[state=inactive]/step:inline-flex"
	}, "Pending")))), steps.length > index + 1 && StepperSeparator({
		class: "group-data-[state=completed]/step:bg-success absolute inset-x-0 start-9 top-4 m-0 group-data-[orientation=horizontal]/stepper-nav:w-[calc(100%-2rem)] group-data-[orientation=horizontal]/stepper-nav:flex-none"
	})))), StepperPanel({
		class: "text-sm"
	}, steps.map((step, index) => StepperContent({
		value: index + 1,
		class: "flex items-center justify-center"
	}, step.title, " content"))), el("div", {
		class: "flex items-center justify-between gap-2.5"
	}, Button({
		variant: "outline",
		onclick: () => s.currentStep = (prev => prev - 1)(s.currentStep),
		disabled: () => s.currentStep === 1
	}, "Previous"), Button({
		variant: "outline",
		onclick: () => s.currentStep = (prev => prev + 1)(s.currentStep),
		disabled: () => s.currentStep === steps.length
	}, "Next")));
}
