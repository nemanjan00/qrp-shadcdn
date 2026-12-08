// Ported from ReUI's c-stepper-40 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Separator } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, CheckSquare, ClockCheck, FileText, Lightbulb, Target, Workflow } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Resolution",
	detail: "Pick the fix: roll api-gateway back to v2.14.1.",
	icon: lucideIcon("lightbulb", Lightbulb, {
		class: "size-3.5",
		"aria-hidden": "true"
	})
}, {
	title: "Scoping",
	detail: "Limit the change to 6 pods in eu-west-1.",
	icon: lucideIcon("target", Target, {
		class: "size-3.5",
		"aria-hidden": "true"
	})
}, {
	title: "Execution",
	detail: "Replace the pods one at a time.",
	icon: lucideIcon("workflow", Workflow, {
		class: "size-3.5",
		"aria-hidden": "true"
	})
}, {
	title: "Verification",
	detail: "Watch error rate and p95 latency for 10 min.",
	icon: lucideIcon("check-square", CheckSquare, {
		class: "size-3.5",
		"aria-hidden": "true"
	})
}, {
	title: "Approval",
	detail: "The incident lead signs off on the fix.",
	icon: lucideIcon("clock-check", ClockCheck, {
		class: "size-3.5",
		"aria-hidden": "true"
	})
}, {
	title: "Summary",
	detail: "Record the root cause and follow-ups.",
	icon: lucideIcon("file-text", FileText, {
		class: "size-3.5",
		"aria-hidden": "true"
	})
}];
const completed = lucideIcon("check", Check, {
	class: "size-2.5",
	"aria-hidden": "true"
});
export default function Pattern() {
	const s = state({
		current: 3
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
	return el("div", {
		class: "@container mx-auto w-full max-w-lg"
	}, Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		orientation: "vertical",
		indicators: {
			completed
		},
		class: "flex flex-col gap-6 @md:flex-row @md:items-start",
		"aria-label": "Incident workflow"
	}, Frame({
		variant: "ghost",
		spacing: "xs",
		class: "w-full max-w-45 shrink-0 bg-transparent p-0 [--frame-panel-py-base:--spacing(1.5)]"
	}, StepperNav({
		class: "gap-1.5"
	}, steps.map((item, index) => {
		const step = index + 1;

		// Every row is a panel whose border stays transparent until it
		// is active, so the selection moves without shifting a row, and
		// gap-1.5 absorbs that border to keep the design's row pitch.
		// 3px under the ghost panel radius lands on the drawn 8px. The
		// theme has no blue token, so the active row takes blue-500.
		return StepperItem({
			step: step
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			render: (attrs, ...children) => FramePanel(attrs, ...children),
			class: "text-muted-foreground hover:bg-muted/50 data-[state=active]:bg-muted/50 data-[state=completed]:text-foreground w-full gap-2 rounded-[calc(var(--frame-panel-radius)-3px)] border-transparent bg-transparent shadow-none data-[state=active]:border-(--frame-panel-border-color) data-[state=active]:text-blue-500"
		}, item.icon, StepperTitle({
			class: "min-w-0 flex-1 truncate leading-5"
		}, item.title), when(() => step < s.current, () => el("span", {
			class: "sr-only"
		}, ", completed")), StepperIndicator({
			class: "data-[state=completed]:bg-success size-3.5 not-data-[state=completed]:hidden data-[state=completed]:text-white"
		}), when(() => step === s.current, () => el("span", {
			"aria-hidden": "true",
			class: "pointer-events-none absolute start-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-e-full bg-blue-500"
		}))));
	}))), Separator({
		"aria-hidden": "true",
		class: "@md:hidden"
	}), Separator({
		"aria-hidden": "true",
		orientation: "vertical",
		class: "hidden @md:block"
	}), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-3 px-2.25 text-start @md:px-0"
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
	}, "Incident closed"), el("p", {
		class: "text-muted-foreground text-sm text-pretty"
	}, "Approved and summarized, with every step done."))), el("div", {
		class: "flex justify-start gap-2"
	}, prevButton, nextButton))));
}
