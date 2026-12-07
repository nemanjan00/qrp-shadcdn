// Ported from ReUI's c-stepper-27 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const checkpoints = [{
	title: "Goods Loaded",
	time: "10:52AM",
	summary: "22 pallets sealed into trailer 4 at the Antwerp depot."
}, {
	title: "Checkpoint 1",
	time: "11:09AM",
	summary: "E19 weigh station at Brecht, axle load check."
}, {
	title: "Checkpoint 2",
	time: "11:27AM",
	summary: "Hazeldonk border post, customs papers pre-filed."
}, {
	title: "Arrival",
	time: "11:46AM",
	summary: "Dock 7 at the Breda warehouse, signature on delivery."
}];

// pathLength counts the ring as 28 units, so the design's 3:1 dash closes in
// seven even dashes instead of leaving a stub at the seam.
function Pending({
	spin = false
} = {}) {
	return el("span", {
		class: "bg-ring/40 text-background flex size-4 rounded-full"
	}, el("svg", {
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		class: cn("size-4", spin && "motion-safe:animate-spin")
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
const indicators = {
	// The design draws the 10px check with a 1.4px line: 3.36 on a 24-unit grid.
	completed: el("span", {
		class: "bg-foreground text-background flex size-4 items-center justify-center rounded-full"
	}, lucideIcon("check", Check, {
		"stroke-width": 3.36,
		class: "size-2.5",
		"aria-hidden": "true"
	})),
	inactive: Pending(),
	loading: Pending({
		spin: true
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
	const allDone = () => s.current > checkpoints.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
		if (step === 1) nextRef.current?.focus();
		if (step > checkpoints.length) prevRef.current?.focus();
	}
	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		indicators: indicators,
		class: "@container max-w-200",
		"aria-label": "Shipment progress"
	}, StepperNav({
		class: "isolate"
	}, checkpoints.map((checkpoint, index) => {
		const step = index + 1;
		const label = () => (step < s.current ? checkpoint.time : `${step === checkpoints.length ? "ETA" : "Est."} ${checkpoint.time}`);

		// The primitive shows loading on the active stop only, so every
		// stop carries the flag: the spinner follows the selection and
		// stands in for the active indicator.
		return StepperItem({
			step: step,
			loading: true,
			class: "relative min-w-0 flex-1 items-stretch"
		}, StepperSeparator({
			// tailwind-merge drops `to-ring/30` for a later `to-ring/40`; utils/merge.js
			// doesn't know the gradient-stop color group, so the example leaves it out.
			// TODO(merge.js): resolve `to-*` gradient colors like tailwind-merge.
			class: () => cn(step + 1 < s.current ? null : "to-ring/30", "from-ring/30 data-[state=completed]:from-ring/40 pointer-events-none absolute inset-x-0 top-7.75 -z-1 m-0 bg-transparent bg-linear-to-r from-50% to-50% mask-[linear-gradient(to_right,transparent_calc(50%_-_0.0625rem),#000_0_calc(50%_+_0.0625rem),transparent_0),radial-gradient(circle,transparent_var(--cutout),#000_0)] mask-intersect mask-size-[0.34375rem_100%,100%_100%] mask-repeat-space [--cutout:0.6875rem] group-data-[orientation=horizontal]/stepper-nav:h-1.5 data-[state=completed]:[--cutout:0rem] @max-lg:-top-px rtl:bg-linear-to-l", step + 1 < s.current && "to-ring/40")
		}), () => step + 1 === s.current && !allDone() && el("span", {
			"aria-hidden": "true",
			class: "bg-background from-info/40 to-info pointer-events-none absolute start-1/2 -end-1/10 top-7.75 ms-1.75 h-1.5 bg-linear-to-r @max-lg:-top-px rtl:bg-linear-to-l"
		}, el("svg", {
			viewBox: "0 0 14 16",
			class: "fill-info absolute -end-1.75 top-1/2 h-4 w-3.5 -translate-y-1/2 rtl:-scale-x-100"
		}, el("path", {
			d: "M12.4 5.07C14.53 6.47 14.53 9.53 12.4 10.93L5.6 15.4C3.21 16.97 0 15.29 0 12.47V3.53C0 .71 3.21-.97 5.6.6Z"
		}))), StepperTrigger({
			tabIndex: () => (allDone() && step === checkpoints.length ? 0 : undefined),
			class: "relative w-full flex-col gap-4"
		}, StepperDescription({
			class: "text-xs whitespace-nowrap @max-lg:sr-only"
		}, label), el("span", {
			class: "flex h-1 items-center"
		}, StepperIndicator({
			class: "size-4 bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		})), StepperTitle({
			class: "mx-1 @max-lg:sr-only"
		}, checkpoint.title), () => step < s.current && el("span", {
			class: "sr-only"
		}, ", completed")));
	})), StepperPanel({
		class: "mt-6 text-center"
	}, checkpoints.map((checkpoint, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, checkpoint.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, checkpoint.summary))), StepperContent({
		value: checkpoints.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Arrived"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Signed for at dock 7 of the Breda warehouse.")), el("div", {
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
