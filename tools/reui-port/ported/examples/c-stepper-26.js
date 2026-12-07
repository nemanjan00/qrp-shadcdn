// Ported from ReUI's c-stepper-26 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const checkpoints = [{
	title: "Goods Loaded",
	time: "10:52AM",
	summary: "18 pallets scanned and sealed at the Rotterdam depot."
}, {
	title: "Checkpoint 1",
	time: "11:09AM",
	summary: "Cleared the A15 weigh station, running on schedule."
}, {
	title: "Checkpoint 2",
	time: "1:06PM",
	summary: "Crossed into Germany at Venlo, about an hour out."
}, {
	title: "Delivery",
	time: "2:15PM",
	summary: "Dock 4 at the Duisburg warehouse, signature required."
}];

// The design draws the 10px check with a 1.4px line: 3.36 on a 24-unit grid.
const completed = lucideIcon("check", Check, {
	"stroke-width": 3.36,
	class: "size-2.5",
	"aria-hidden": "true"
});

// pathLength counts the ring as 28 units, so the 3:1 dash pattern closes in
// seven even dashes instead of leaving a stub at the seam.
function DashedRing({
	spin = false
} = {}) {
	return el("svg", {
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		class: cn("size-4", spin && "motion-safe:animate-spin")
	}, el("circle", {
		cx: "8",
		cy: "8",
		r: "4.45",
		stroke: "currentColor",
		"stroke-width": "1.6",
		"stroke-dasharray": "3 1",
		pathLength: 28
	}));
}
const indicators = {
	completed,
	inactive: DashedRing(),
	loading: DashedRing({
		spin: true
	})
};
export default function Pattern() {
	const s = state({
		current: 2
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
		"aria-label": "Shipment tracking"
	}, StepperNav(checkpoints.map((checkpoint, index) => {
		const step = index + 1;

		// The primitive shows loading on the active checkpoint only, so
		// every checkpoint carries the flag and the spinner follows the
		// selection.
		return StepperItem({
			step: step,
			loading: true,
			class: "min-w-0 flex-1 items-stretch"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === checkpoints.length ? 0 : undefined),
			class: "w-full flex-col gap-4"
		}, StepperDescription({
			class: "text-xs whitespace-nowrap @max-lg:sr-only"
		}, () => step <= s.current ? checkpoint.time : el("span", {
			"aria-hidden": "true"
		}, "--")), el("span", {
			class: "flex h-1 w-full items-center gap-0.75"
		}, el("span", {
			class: "bg-ring/20 flex h-full flex-1 group-first/step:rounded-s-full"
		}, el("span", {
			class: "group-data-[state=active]/step:bg-foreground flex-1 rounded-s-full"
		})), StepperIndicator({
			class: "bg-ring/20 text-ring data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=completed]:bg-ring/20 data-[state=completed]:text-ring size-4"
		}), el("span", {
			class: "bg-ring/20 flex h-full flex-1 group-last/step:rounded-e-full"
		}, el("span", {
			class: "group-data-[state=active]/step:bg-foreground flex-1 rounded-e-full"
		}))), StepperTitle({
			class: "mx-1 data-[state=active]:font-semibold @max-lg:sr-only"
		}, checkpoint.title), () => step < s.current && el("span", {
			class: "sr-only"
		}, ", completed"), () => step === s.current && el("span", {
			class: "sr-only"
		}, ", in progress")));
	})), el("div", {
		class: "mt-6 flex flex-col gap-3 text-center"
	}, StepperPanel(checkpoints.map((checkpoint, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, checkpoint.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, checkpoint.summary))), StepperContent({
		value: checkpoints.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Delivered"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Signed for at dock 4 of the Duisburg warehouse."))), el("div", {
		class: "flex justify-center gap-2"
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
