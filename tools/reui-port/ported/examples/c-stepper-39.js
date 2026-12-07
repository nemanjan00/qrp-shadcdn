// Ported from ReUI's c-stepper-39 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Separator, cn } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel, IconTile, Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check, ClipboardCheck, ListChecks, ScrollText, Workflow } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// React's useId: an id unique to each rendered instance.
let ids = 0;
const useId = () => `c-stepper-39-${++ids}`;
const steps = [{
	title: "Resolution",
	detail: "Choose between a rollback, a scale-out or a hotfix.",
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
	detail: "Write up the timeline, root cause and follow-ups.",
	icon: lucideIcon("scroll-text", ScrollText, {})
}];
const completed = lucideIcon("check", Check, {
	class: "size-2.5",
	"aria-hidden": "true"
});
export default function Pattern() {
	// The primitive derives tab ids from the step number alone and points
	// aria-controls at a panel nothing renders, so both are scoped here.
	const id = useId();
	const panelId = `${id}-panel`;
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
	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		orientation: "vertical",
		indicators: {
			completed
		},
		class: "@container w-full max-w-xl pt-2",
		"aria-label": "Incident resolution"
	}, el("div", {
		class: "flex flex-col gap-6 @md:flex-row @md:items-start"
	}, Frame({
		spacing: "xs",
		class: "w-full max-w-60 shrink-0 border-0 bg-transparent p-0"
	}, StepperNav({
		class: "gap-2"
	}, steps.map((item, index) => {
		const step = index + 1;
		const done = () => step < s.current;
		const tile = (isDone) => IconTile({
			variant: isDone ? "solid" : "outline",
			size: "xs",
			class: cn("shadow-xs [--icon-tile-size:--spacing(7)]", isDone ? "bg-success border border-white/15 text-white" : "border-ring/30"),
			"aria-hidden": "true"
		}, item.icon.cloneNode(true));
		return StepperItem({
			step: step,
			class: "relative isolate"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			id: `${id}-tab-${step}`,
			"aria-controls": panelId,
			render: (attrs, ...children) => FramePanel(attrs, ...children),
			class: "hover:border-ring/60 data-[state=active]:border-ring/50 data-[state=active]:bg-input/20 data-[state=completed]:border-success data-[state=completed]:from-success/5 data-[state=completed]:to-success/5 w-full gap-2 rounded-(--frame-panel-radius) px-2.5 shadow-none data-[state=completed]:bg-linear-to-b"
		}, when(done, () => tile(true), () => tile(false)), el("div", {
			class: "flex min-w-0 flex-col"
		}, StepperTitle({
			class: "data-[state=completed]:text-success-foreground dark:data-[state=completed]:text-success truncate leading-5"
		}, item.title), StepperDescription({
			class: "truncate text-xs"
		}, "Step ", step), when(done, () => el("span", {
			class: "sr-only"
		}, ", completed")))), StepperIndicator({
			class: "data-[state=completed]:bg-success pointer-events-none absolute end-[calc(max(0px,var(--frame-panel-radius))*0.4-0.4375rem)] top-[calc(max(0px,var(--frame-panel-radius))*0.1-0.4375rem)] z-10 size-3.5 border border-white/8 shadow-sm not-data-[state=completed]:hidden data-[state=completed]:text-white"
		}));
	}))), Separator({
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
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, item.detail)))), StepperContent({
		value: steps.length + 1
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-sm font-medium"
	}, "Incident resolved"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Every step is done and the incident closed.")))), el("div", {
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
