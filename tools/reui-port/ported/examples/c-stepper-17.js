// Ported from ReUI's c-stepper-17 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check, CircleDashed } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Account",
	description: "Create your login"
}, {
	title: "Workspace",
	description: "Name your workspace"
}, {
	title: "Team",
	description: "Invite your teammates"
}, {
	title: "Billing",
	description: "Choose a plan"
}, {
	title: "Review",
	description: "Confirm and launch"
}];
function Pending() {
	return el("span", {
		class: "bg-ring/80 flex size-3 items-center justify-center rounded-full text-white"
	}, lucideIcon("circle-dashed", CircleDashed, {
		class: "size-2",
		"aria-hidden": "true"
	}));
}

// The current step trades its solid ring for a dashed track with a 2px green
// arc spinning over it, inset so the arc stays inside the box and 1px clear
// of the dot. pathLength={44} counts the ring as 44 units, so the track closes
// in eleven 3+1 dashes at any size; only the arc moves.
function Current() {
	return el("span", {
		class: "relative flex size-4 items-center justify-center"
	}, el("svg", {
		viewBox: "0 0 16 16",
		fill: "none",
		"stroke-width": "1",
		"aria-hidden": "true",
		class: "absolute inset-0 size-full"
	}, el("circle", {
		cx: "8",
		cy: "8",
		r: "7",
		pathLength: 44,
		"stroke-dasharray": "3 1",
		class: "stroke-ring/50"
	}), el("circle", {
		cx: "8",
		cy: "8",
		r: "7",
		pathLength: 44,
		"stroke-width": "2",
		"stroke-linecap": "round",
		"stroke-dasharray": "15 29",
		class: "stroke-success origin-center motion-safe:animate-spin"
	})), el("span", {
		class: "bg-ring/80 size-2.5 rounded-full"
	}));
}

// The 16px ring keeps a transparent fill and the 12px dot inside it carries
// the state color, so the 1px gap between them shows whatever surface is behind.
const indicators = {
	completed: el("span", {
		class: "bg-success flex size-3 items-center justify-center rounded-full text-white"
	}, lucideIcon("check", Check, {
		class: "size-2.5",
		"aria-hidden": "true"
	})),
	inactive: Pending(),
	loading: Current()
};
export default function Pattern() {
	const s = state({
		current: 4
	});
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
		indicators: indicators,
		class: "max-w-60 space-y-6",
		"aria-label": "Workspace setup"
	}, StepperNav(steps.map((item, index) => {
		const step = index + 1;

		// The primitive shows loading on the active step only, so every
		// step carries the flag, the spinner follows the selection and
		// `indicators` needs no `active` entry.
		return StepperItem({
			step: step,
			loading: true
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			"aria-label": `Step ${step}: ${item.title}`,
			class: "relative after:absolute after:-inset-1"
		}, StepperIndicator({
			class: "border-ring/80 data-[state=completed]:border-success size-4 border bg-transparent data-[state=active]:border-0 data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		})), step < steps.length && StepperSeparator({
			// tailwind-merge drops `to-ring/80` for a later `to-success`; utils/merge.js
			// doesn't know the gradient-stop color group, so the example leaves it out.
			// TODO(merge.js): resolve `to-*` gradient colors like tailwind-merge.
			class: () => (step + 1 < s.current
				? cn("from-ring/80 data-[state=completed]:from-success bg-transparent bg-linear-to-r to-70% mask-[radial-gradient(circle_closest-side,#000_90%,transparent)] mask-size-[0.375rem_0.1875rem] mask-repeat-space group-data-[orientation=horizontal]/stepper-nav:h-0.75 rtl:bg-linear-to-l", "to-success")
				: cn("from-ring/80 to-ring/80 data-[state=completed]:from-success bg-transparent bg-linear-to-r to-70% mask-[radial-gradient(circle_closest-side,#000_90%,transparent)] mask-size-[0.375rem_0.1875rem] mask-repeat-space group-data-[orientation=horizontal]/stepper-nav:h-0.75 rtl:bg-linear-to-l", "data-[state=completed]:to-ring"))
		}));
	})), StepperPanel({
		class: "text-center"
	}, steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "Step ", index + 1, " of ", steps.length), el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, item.description))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", steps.length, " steps done"), el("p", {
		class: "text-sm font-medium"
	}, "Workspace ready"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Setup is complete and your team can sign in.")), el("div", {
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
