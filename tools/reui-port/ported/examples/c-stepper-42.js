// Ported from ReUI's c-stepper-42 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Separator } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
const steps = [{
	title: "Resolution Planning",
	detail: "Hotfix chosen over a rollback, with an owner per service."
}, {
	title: "Scope Alignment",
	detail: "Checkout and payments are in scope, search waits a sprint."
}, {
	title: "Implementation",
	detail: "Rolling the patch out to 6 pods behind a feature flag."
}, {
	title: "Outcome Verification",
	detail: "Watching error rate and p95 latency for 30 minutes."
}, {
	title: "Final Summary",
	detail: "Root cause, timeline and follow-ups for the postmortem."
}];

// The step in progress splits its 40px bar into four 8px dashes.
const active = el("span", {
	class: "flex h-10 flex-col justify-between"
}, [1, 2, 3, 4].map(() => el("span", {
	class: "h-2 w-0.5 rounded-full bg-blue-500"
})));
export default function Pattern() {
	const s = state({
		current: 2
	});
	const prevRef = { current: null };
	const nextRef = { current: null };
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > steps.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
		if (step === 1) nextRef.current?.focus();
		if (step > steps.length) prevRef.current?.focus();
	}

	// Side by side from 28rem, which leaves 13rem beside the 13rem steps for
	// the text and the Previous and Next row. Below that both stack in the
	// same 13rem column.
	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		orientation: "vertical",
		indicators: {
			active
		},
		class: "@container mx-auto max-w-lg",
		"aria-label": "Incident resolution"
	}, el("div", {
		class: "mx-auto flex max-w-52 flex-col gap-6 @md:max-w-none @md:flex-row @md:items-start"
	}, StepperNav({
		class: "w-full gap-3 @md:w-52 @md:shrink-0"
	}, steps.map((item, index) => {
		const step = index + 1;
		return StepperItem({
			step: step,
			class: "items-stretch"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "gap-1.5 focus-visible:ring-0"
		}, StepperIndicator({
			class: "bg-input data-[state=completed]:bg-success h-10 w-0.5 data-[state=active]:bg-transparent"
		}), el("div", {
			class: "ring-ring/50 flex min-w-0 flex-col justify-center self-stretch rounded-full px-2.5 text-start in-focus-visible:ring-3"
		}, StepperTitle({
			class: "data-[state=inactive]:text-muted-foreground truncate leading-5"
		}, item.title), StepperDescription({
			class: "text-xs whitespace-nowrap"
		}, "Step ", step), () => step < s.current && el("span", {
			class: "sr-only"
		}, ", completed"))));
	})), Separator({
		"aria-hidden": "true",
		class: "@md:hidden"
	}), Separator({
		"aria-hidden": "true",
		orientation: "vertical",
		class: "hidden @md:block"
	}), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-3 text-start"
	}, StepperPanel(steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "Step ", index + 1, " of ", steps.length), el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm text-pretty"
	}, item.detail))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", steps.length, " steps done"), el("p", {
		class: "text-sm font-medium"
	}, "Incident resolved"), el("p", {
		class: "text-muted-foreground text-sm text-pretty"
	}, "The final summary is shared and the incident closed."))), el("div", {
		class: "flex justify-start gap-2"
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
	}, "Next")))));
}
