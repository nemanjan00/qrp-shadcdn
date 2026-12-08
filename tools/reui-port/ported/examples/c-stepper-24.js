// Ported from ReUI's c-stepper-24 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, ClipboardCheck, ListChecks, ScrollText, Workflow } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Choose Resolution",
	description: "Pick one of the resolution options",
	detail: "Comparing 3 fixes by risk and time to recover.",
	icon: lucideIcon("list-checks", ListChecks, {})
}, {
	title: "Execute Resolution",
	description: "Verify details and proceed",
	detail: "Rolling back api-gateway to v2.14.1 on 6 pods.",
	icon: lucideIcon("workflow", Workflow, {})
}, {
	title: "Verify Outcome",
	description: "Confirm the issue is resolved",
	detail: "Watching error rate and latency for 10 minutes.",
	icon: lucideIcon("clipboard-check", ClipboardCheck, {})
}, {
	title: "Resolution Summary",
	description: "View actions taken",
	detail: "Writing up the timeline and every action taken.",
	icon: lucideIcon("scroll-text", ScrollText, {})
}];
const completed = el("span", {
	class: "border-success bg-success/10 text-success flex size-4 items-center justify-center rounded-full border"
}, lucideIcon("check", Check, {
	class: "size-3",
	"aria-hidden": "true"
}), el("span", {
	class: "sr-only"
}, "Completed"));

// A repeating conic mask cuts the ring into eleven dashes at the design's 3:1
// rhythm. The stroke overhangs the 14px box by half its width, so it centers
// on the box as the design's does. The spinner is a 139deg arc over it that
// holds still under reduced motion, where it reads as the design's static arc.
function Ring({
	spin = false
} = {}) {
	return el("span", {
		class: "relative block size-3.5"
	}, el("span", {
		class: "border-ring/50 absolute -inset-[0.8px] rounded-full border-[1.6px] mask-[repeating-conic-gradient(from_36deg,#000_0_calc(270deg/11),transparent_0_calc(360deg/11))]"
	}), spin && [el("span", {
		class: "absolute -inset-[0.8px] rounded-full border-[1.6px] border-blue-500 mask-[conic-gradient(from_-28deg,#000_139deg,transparent_0)] motion-safe:animate-spin"
	}), el("span", {
		class: "sr-only"
	}, "In progress")]);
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
		orientation: "vertical",
		indicators: indicators,
		class: "max-w-115",
		"aria-label": "Incident resolution"
	}, el("div", {
		class: "flex flex-col gap-6"
	}, StepperNav({
		class: "w-full"
	}, Frame({
		variant: "ghost",
		spacing: "xs",
		stacked: true
	}, steps.map((item, index) => // The trigger sits inside the padding, so the panel paints the
	// hover, selected and focus states for the whole row.
		FramePanel({
			class: "hover:bg-muted has-data-[state=active]:bg-muted has-focus-visible:ring-ring/50 has-focus-visible:ring-3 has-focus-visible:ring-inset"
		}, StepperItem({
			step: index + 1,
			loading: true
		}, StepperTrigger({
			tabIndex: () => (allDone() && index + 1 === steps.length ? 0 : undefined),
			class: "w-full gap-2 text-start after:absolute after:inset-0 focus-visible:ring-0"
		}, IconTile({
			variant: "frame",
			size: "sm",
			class: "bg-input/50 text-muted-foreground group-data-[state=active]/step:bg-input group-data-[state=completed]/step:bg-success/20 after:border-ring/30 after:bg-background group-data-[state=completed]/step:after:bg-success border-transparent [--icon-tile-icon-size:--spacing(3.5)] [--icon-tile-size:--spacing(8.5)] group-data-[state=active]/step:text-blue-500 group-data-[state=completed]/step:text-white after:shadow-sm group-data-[state=completed]/step:after:border-white/8",
			"aria-hidden": "true"
		}, item.icon), el("div", {
			class: "flex min-w-0 flex-1 flex-col gap-1"
		}, StepperTitle(item.title), StepperDescription({
			class: "text-xs"
		}, item.description)), StepperIndicator({
			class: "size-3.5 overflow-visible bg-transparent data-[state=active]:bg-transparent data-[state=completed]:size-4 data-[state=completed]:bg-transparent"
		}))))))), el("div", {
		class: "flex flex-col gap-3 text-start"
	}, StepperPanel(steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "Step ", index + 1, " of ", steps.length), el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, item.detail))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", steps.length, " steps done"), el("p", {
		class: "text-sm font-medium"
	}, "Incident resolved"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Every step is complete and the case can close."))), el("div", {
		class: "flex justify-start gap-2"
	}, prevButton, nextButton))));
}
