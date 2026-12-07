// Ported from ReUI's c-stepper-41 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, Separator } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel, Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check, CircleDashed } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// React's useId: an id unique to each rendered instance.
let ids = 0;
const useId = () => `c-stepper-41-${++ids}`;
const steps = [{
	title: "Resolution",
	detail: "Weighing a rollback against a hotfix."
}, {
	title: "Scoping",
	detail: "Confirming only 6 pods in eu-west-1 are hit."
}, {
	title: "Execution",
	detail: "Rolling api-gateway back to v2.14.1."
}, {
	title: "Verification",
	detail: "Watching error rate and p95 latency."
}, {
	title: "Approval",
	detail: "Waiting on the incident lead to sign off."
}, {
	title: "Summary",
	detail: "Writing up the root cause and follow-ups."
}];

// The design draws the 10px check with a 1.2px line: 2.88 on a 24-unit grid.
// *:stroke-[2.88] repeats it on the paths, so the weight holds where a
// wrapper drops the prop.
const completed = el("span", {
	class: "border-success bg-success/10 text-success flex size-3.5 items-center justify-center rounded-full border"
}, lucideIcon("check", Check, {
	"stroke-width": 2.88,
	class: "size-2.5 *:stroke-[2.88]",
	"aria-hidden": "true"
}));
const pending = lucideIcon("circle-dashed", CircleDashed, {
	class: "text-ring/60 size-3.5",
	"aria-hidden": "true"
});

// The drawn ring: r=6 at a 1.2px stroke, a 3:1 dashed track and a 140deg
// arc from -118deg. The track is evened out to ten dashes, so no long seam
// dash shows as the arc spins past. The arc starts through its dash offset
// because the spin's CSS transform would replace a rotate() attribute.
const loading = el("svg", {
	viewBox: "0 0 14 14",
	fill: "none",
	"stroke-width": 1.2,
	class: "size-3.5",
	"aria-hidden": "true"
}, el("circle", {
	cx: "7",
	cy: "7",
	r: "6",
	pathLength: 40,
	"stroke-dasharray": "3 1",
	transform: "rotate(-54 7 7)",
	class: "stroke-ring/80"
}), el("circle", {
	cx: "7",
	cy: "7",
	r: "6",
	pathLength: 360,
	"stroke-dasharray": "140 220",
	"stroke-dashoffset": 118,
	class: "origin-center stroke-blue-500 motion-safe:animate-spin"
}));
const indicators = {
	completed,
	inactive: pending,
	loading
};
export default function Pattern() {
	// The primitive derives tab ids from the step number alone and points
	// aria-controls at a panel nothing renders, so both are scoped here.
	const id = useId();
	const panelId = `${id}-panel`;
	const s = state({
		current: 3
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
		indicators: indicators,
		class: "@container mx-auto max-w-lg",
		"aria-label": "Incident response"
	}, el("div", {
		class: "flex flex-col gap-6 @md:flex-row @md:items-start"
	}, Frame({
		variant: "ghost",
		spacing: "xs",
		class: "w-45 shrink-0 bg-transparent p-0 [--frame-panel-py-base:--spacing(1.5)]"
	}, StepperNav({
		class: "gap-1.5"
	}, steps.map((item, index) => {
		const step = index + 1;
		const status = () => (step < s.current ? "completed" : step === s.current ? "in progress" : "upcoming");

		// The primitive shows loading on the active step only, so every
		// step carries the flag and the spinner follows the selection.
		return StepperItem({
			step: step,
			loading: true
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			id: `${id}-tab-${step}`,
			"aria-controls": panelId,
			render: (attrs, ...children) => FramePanel(attrs, ...children),
			class: "hover:bg-muted/50 data-[state=active]:bg-muted/50 w-full gap-2 rounded-[calc(var(--frame-panel-radius)-3px)] border-transparent bg-transparent px-[calc(var(--frame-panel-px)-1px)] shadow-none data-[state=active]:border-(--frame-panel-border-color)"
		}, StepperIndicator({
			class: "size-3.5 overflow-visible bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		}), StepperTitle({
			class: "data-[state=inactive]:text-muted-foreground min-w-0 flex-1 truncate leading-5 data-[state=active]:text-blue-500"
		}, item.title), el("span", {
			class: "sr-only"
		}, ", ", status), () => step === s.current && el("span", {
			"aria-hidden": "true",
			class: "pointer-events-none absolute start-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-e-full bg-blue-500"
		})));
	}))), Separator({
		"aria-hidden": "true",
		class: "@md:hidden"
	}), Separator({
		"aria-hidden": "true",
		orientation: "vertical",
		class: "hidden @md:block"
	}), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-3 px-2 text-start @md:px-0"
	}, StepperPanel(steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "Step ", index + 1, " of ", steps.length), el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm text-pretty"
	}, item.detail)))), StepperContent({
		value: steps.length + 1
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", steps.length, " steps done"), el("p", {
		class: "text-sm font-medium"
	}, "Response complete"), el("p", {
		class: "text-muted-foreground text-sm text-pretty"
	}, "The incident is approved, summarized and closed.")))), el("div", {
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
