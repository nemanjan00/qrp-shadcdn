// Ported from ReUI's c-stepper-19 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Empty, EmptyDescription, EmptyHeader } from "@nemanjan00/qrp-shadcdn";
import { Frame, FrameHeader, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, MoveRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Choose Resolution",
	description: "Pick one of the resolution options",
	empty: "Resolution options appear here"
}, {
	title: "Execute Resolution",
	description: "Verify details and proceed",
	empty: "Details to verify appear here"
}, {
	title: "Resolution Summary",
	description: "View actions taken",
	empty: "Actions taken appear here"
}];

// The frame tile's 1px border, made transparent, plus its 2px inset form the
// 3px ring around a 28px card. The tile also takes the focus ring from the
// pill-shaped trigger, so the ring follows its corners in every style. The
// indicator goes overflow-visible so that ring is not clipped.
const completed = IconTile({
	variant: "frame",
	size: "sm",
	class: "bg-success/20 after:bg-success in-focus-visible:ring-ring/50 border-transparent text-white [--icon-tile-size:--spacing(8.5)] after:border-white/8 after:shadow-sm in-focus-visible:ring-3",
	"aria-hidden": "true"
}, lucideIcon("check", Check, {}));

// r=7 gives a circumference of 44: the track is eleven 3+1 dashes and the
// arc is 17 long (139 degrees), starting at 11 o'clock as drawn. Only the arc
// spins, so the dashed track holds still.
function Ring({
	spin = false
} = {}) {
	return IconTile({
		variant: "frame",
		size: "sm",
		class: "bg-input/50 after:bg-background after:border-ring/30 in-focus-visible:ring-ring/50 border-transparent [--icon-tile-size:--spacing(8.5)] after:shadow-sm in-focus-visible:ring-3",
		"aria-hidden": "true"
	}, el("svg", {
		viewBox: "0 0 16 16",
		fill: "none",
		"stroke-width": "1.6"
	}, el("circle", {
		cx: "8",
		cy: "8",
		r: "7",
		pathLength: 44,
		"stroke-dasharray": "3 1",
		class: "stroke-ring/50"
	}), spin && el("circle", {
		cx: "8",
		cy: "8",
		r: "7",
		pathLength: 44,
		"stroke-dasharray": "17 27",
		"stroke-dashoffset": "14.4",
		class: "stroke-success origin-center motion-safe:animate-spin"
	})));
}
const indicators = {
	completed,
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
		"aria-label": "Resolution steps"
	}, Frame({
		variant: "ghost",
		spacing: "sm",
		class: "bg-muted dark:bg-input/50"
	}, FrameHeader({
		class: "px-2.75 py-1"
	}, StepperNav(steps.map((item, index) => {
		const step = index + 1;

		// The primitive shows loading on the active step only, so every
		// step carries the flag and the spinner follows the selection.
		// flex-auto shares the free width equally, so every arrow keeps
		// the same gap on both sides.
		return StepperItem({
			step: step,
			loading: true,
			class: "min-w-0 not-last:flex-auto"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "min-w-0 gap-2 focus-visible:ring-0"
		}, StepperIndicator({
			class: "size-8.5 overflow-visible bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		}), el("div", {
			class: "flex min-w-0 flex-col text-start @max-xl:sr-only"
		}, StepperTitle({
			class: "truncate leading-5"
		}, item.title), StepperDescription({
			class: "truncate text-xs"
		}, item.description), when(() => step < s.current, () => el("span", {
			class: "sr-only"
		}, ", completed")), when(() => step === s.current, () => el("span", {
			class: "sr-only"
		}, ", in progress")))), step < steps.length && el("span", {
			class: "flex flex-1 justify-center px-1.5"
		}, lucideIcon("move-right", MoveRight, {
			class: "text-ring/80 size-3.5 shrink-0 rtl:rotate-180",
			"aria-hidden": "true"
		})));
	}))), FramePanel({
		class: "py-11 shadow-none"
	}, StepperPanel(steps.map((item, index) => StepperContent({
		value: index + 1
	}, Empty({
		class: "p-0"
	}, EmptyHeader(EmptyDescription({
		class: "text-sm"
	}, item.empty))))), StepperContent({
		value: steps.length + 1
	}, Empty({
		class: "p-0"
	}, EmptyHeader(EmptyDescription({
		class: "text-sm"
	}, "Resolution complete"))))), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton))));
}
