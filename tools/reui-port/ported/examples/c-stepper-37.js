// Ported from ReUI's c-stepper-37 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, ClipboardCheck, ListChecks, ScrollText, Workflow } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Resolution",
	detail: "Choose a fix: roll back, scale out or patch forward.",
	icon: lucideIcon("list-checks", ListChecks, {})
}, {
	title: "Execute",
	detail: "Roll api-gateway back to v2.14.1 across 6 pods.",
	icon: lucideIcon("workflow", Workflow, {})
}, {
	title: "Verify",
	detail: "Watch error rate and p95 latency for 10 minutes.",
	icon: lucideIcon("clipboard-check", ClipboardCheck, {})
}, {
	title: "Summary",
	detail: "Record the timeline, root cause and follow-ups.",
	icon: lucideIcon("scroll-text", ScrollText, {})
}];
const completed = lucideIcon("check", Check, {
	class: "size-2.5",
	"aria-hidden": "true"
});
export default function Pattern() {
	const s = state({
		current: 2
	});
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > steps.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to its partner.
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
		indicators: {
			completed
		},
		class: "@container flex max-w-150 flex-col gap-6 pt-2",
		"aria-label": "Incident resolution"
	}, Frame({
		spacing: "xs",
		class: "border-0 bg-transparent p-0"
	}, StepperNav({
		class: "grid grid-cols-2 gap-2 @xl:grid-cols-4"
	}, steps.map((item, index) => {
		const step = index + 1;
		const done = () => step < s.current;
		const tile = (isDone) => IconTile({
			variant: isDone ? "solid" : "outline",
			size: "xs",
			class: cn("shadow-xs [--icon-tile-size:--spacing(7)]", isDone ? "bg-success text-white ring-1 ring-white/15" : "border-ring/30"),
			"aria-hidden": "true"
		}, item.icon.cloneNode(true));
		return StepperItem({
			step: step,
			class: "isolate"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			render: (attrs, ...children) => FramePanel(attrs, ...children),
			class: "hover:border-ring/60 data-[state=active]:border-ring/50 data-[state=active]:bg-input/20 data-[state=completed]:border-success data-[state=completed]:from-success/5 data-[state=completed]:to-success/5 min-w-0 gap-2 overflow-visible rounded-(--frame-panel-radius) px-2.5 shadow-none data-[state=completed]:bg-linear-to-b"
		}, when(done, () => tile(true), () => tile(false)), el("div", {
			class: "flex min-w-0 flex-col"
		}, StepperTitle({
			class: "data-[state=completed]:text-success-foreground dark:data-[state=completed]:text-success truncate leading-5"
		}, item.title), StepperDescription({
			class: "truncate text-xs"
		}, "Step ", step), when(done, () => el("span", {
			class: "sr-only"
		}, ", completed"))), StepperIndicator({
			class: "data-[state=completed]:bg-success absolute end-[calc(max(0px,var(--frame-panel-radius))*0.4-8px)] top-[calc(max(0px,var(--frame-panel-radius))*0.2-9px)] size-3.5 shadow-sm ring-1 ring-white/8 not-data-[state=completed]:hidden data-[state=completed]:text-white"
		})));
	}))), StepperPanel({
		class: "text-center"
	}, steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, item.detail))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Incident resolved"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Every step is recorded and the incident closed.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton)));
}
