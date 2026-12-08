// Ported from ReUI's c-stepper-22 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { IconStack } from "@nemanjan00/qrp-shadcdn/reui/icon-stack";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Building2, Check, CircleCheck, ClipboardCheck, CreditCard, Mail } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Company details",
	description: "Legal name and tax ID for your invoices.",
	color: "text-info",
	icon: lucideIcon("building-2", Building2, {
		class: "size-4"
	})
}, {
	title: "Payment method",
	description: "The card charged at each renewal.",
	color: "text-warning",
	icon: lucideIcon("credit-card", CreditCard, {
		class: "size-4"
	})
}, {
	title: "Billing contact",
	description: "Who receives invoices and receipts.",
	// The theme has no blue token, so this step takes the palette color.
	color: "text-blue-500",
	icon: lucideIcon("mail", Mail, {
		class: "size-4"
	})
}, {
	title: "Review",
	description: "Confirm the plan and start billing.",
	color: "text-success",
	icon: lucideIcon("clipboard-check", ClipboardCheck, {
		class: "size-4"
	})
}];

// The design's 3:1 dashed ring. pathLength counts the circle as 36 units, so
// the dashes close in nine even segments with no stub at the seam. Loading
// dims the track and lays a 39% arc over it, resting at the design's angle
// (11 to 4 o'clock) when motion is reduced.
function Ring({
	spin = false
} = {}) {
	return el("svg", {
		viewBox: "0 0 14 14",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "1.4",
		"aria-hidden": "true",
		class: "size-3.5"
	}, el("circle", {
		cx: "7",
		cy: "7",
		r: "6",
		"stroke-dasharray": "3 1",
		pathLength: 36,
		"stroke-opacity": spin ? 0.4 : 1
	}), spin && el("circle", {
		cx: "7",
		cy: "7",
		r: "6",
		"stroke-dasharray": "39 61",
		"stroke-dashoffset": 33,
		pathLength: 100,
		class: "origin-center motion-safe:animate-spin"
	}));
}
const indicators = {
	// The design draws the 14px ring with a 1.4px line: 2.4 on a 24-unit grid.
	completed: lucideIcon("circle-check", CircleCheck, {
		"stroke-width": 2.4,
		class: "size-3.5",
		"aria-hidden": "true"
	}),
	inactive: Ring(),
	loading: Ring({
		spin: true
	})
};
export default function Pattern() {
	const s = state({
		current: 2
	});
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > steps.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
		if (step === 1) nextButton.focus();
		if (step > steps.length) prevButton.focus();
	}
	const prevButton = Button({
		variant: "outline",
		size: "sm",
		disabled: () => s.current === 1,
		onclick: () => goTo(s.current - 1)
	}, "Previous");
	const nextButton = Button({
		variant: "outline",
		size: "sm",
		disabled: allDone,
		onclick: () => goTo(s.current + 1)
	}, "Next");
	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		indicators: indicators,
		class: "@container max-w-175",
		"aria-label": "Billing setup"
	}, Frame({
		class: "w-full",
		variant: "ghost"
	}, FramePanel(StepperPanel({
		class: "pt-3"
	}, steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("div", {
		class: "flex flex-col items-center text-center"
	}, IconStack({
		"aria-hidden": "true",
		class: "mb-2"
	}, item.icon), el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground mt-0.5 text-sm text-balance"
	}, item.description)))), StepperContent({
		value: steps.length + 1
	}, el("div", {
		class: "flex flex-col items-center text-center"
	}, IconStack({
		"aria-hidden": "true",
		class: "mb-2"
	}, lucideIcon("check", Check, {
		class: "size-4"
	})), el("p", {
		class: "text-sm font-medium"
	}, "Billing ready"), el("p", {
		class: "text-muted-foreground mt-0.5 text-sm text-balance"
	}, "Invoices start with your next renewal.")))), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton), el("div", {
		class: "-mx-(--frame-panel-px) mt-4 -mb-(--frame-panel-py) flex"
	}, StepperNav(steps.map((item, index) => {
		const step = index + 1;
		const status = () => (step < s.current ? ", completed" : step === s.current ? ", in progress" : "");

		// Each step owns a color, which the bar and indicator take
		// through currentColor. Off the active step the title turns
		// muted and the indicator dims to 40%. Every step carries the
		// loading flag so the spinner follows the selection.
		return StepperItem({
			step: step,
			loading: true,
			class: "min-w-0 flex-1"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			"aria-label": () => `Step ${step}: ${item.title}${status()}`,
			class: "min-w-0 flex-1 rounded-none focus-visible:ring-inset"
		}, el("span", {
			class: cn("flex h-9.5 min-w-0 flex-1 flex-col justify-between pt-2", item.color)
		}, el("span", {
			class: "flex items-center justify-between gap-1 px-3 whitespace-nowrap"
		}, StepperTitle({
			class: "text-current/60 data-[state=active]:text-current"
		}, el("span", {
			class: "@max-md:hidden"
		}, "Step "), step), StepperIndicator({
			class: "size-3.5 bg-transparent text-current opacity-40 data-[state=active]:bg-transparent data-[state=active]:text-current data-[state=active]:opacity-100 data-[state=completed]:bg-transparent data-[state=completed]:text-current"
		})), el("span", {
			"aria-hidden": "true",
			class: "h-1 bg-current transition-all group-data-[state=active]/step:h-2 group-data-[state=active]/step:rounded-t-[min(calc(var(--radius-sm)-2px),var(--frame-panel-radius))]"
		}))));
	}))))));
}
