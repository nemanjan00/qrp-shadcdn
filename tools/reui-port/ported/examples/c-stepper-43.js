// Ported from ReUI's c-stepper-43 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Collapsible, CollapsibleContent, Separator, cn } from "@nemanjan00/qrp-shadcdn";
import { Frame, Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check, ChevronRight, CircleDashed } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// React's useId: an id unique to each rendered instance.
let ids = 0;
const useId = () => `c-stepper-43-${++ids}`;
const phases = [{
	title: "Resolution Planning",
	tasks: ["Review Ticket", "Find Root Cause", "Draft Plan"]
}, {
	title: "Scope Alignment",
	tasks: ["Confirm Impact", "Agree on Scope", "Assign Owners"]
}, {
	title: "Implementation",
	tasks: ["Configure Solution", "Connect Systems", "Apply Changes", "Run Workflow", "Prepare Output"]
}, {
	title: "Outcome Verification",
	tasks: ["Run Tests", "Validate Results", "Confirm with Customer"]
}, {
	title: "Final Summary",
	tasks: ["Write Summary", "Share Report", "Close Ticket"]
}];

// The indicator's own border draws the ring, so one check serves the 18px
// phase ring and the 14px task ring. The drawn 1.2px line is 2.88 on the
// 24-unit grid; *:stroke-[2.88] repeats it where a wrapper drops the prop.
const completed = lucideIcon("check", Check, {
	"stroke-width": 2.88,
	class: "size-2.5 *:stroke-[2.88]",
	"aria-hidden": "true"
});
const pending = lucideIcon("circle-dashed", CircleDashed, {
	class: "size-3.5",
	"aria-hidden": "true"
});

// The drawn ring: r=6 at a 1.2px stroke, a 3:1 dashed track and a 140deg
// arc from -118deg. The track is evened out to ten dashes so no long seam
// dash shows as the arc spins past, and the arc starts through its dash
// offset because the spin's transform would replace a rotate() attribute.
const running = el("svg", {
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
const taskIndicators = {
	completed,
	inactive: pending,
	loading: running
};
export default function Pattern() {
	const id = useId();
	const s = state({
		phase: 3,
		task: 3,
		open: true
	});
	const panelId = `${id}-panel`;
	const prevRef = { current: null };
	const nextRef = { current: null };
	const atStart = () => s.phase === 1 && s.task === 1;
	// One past the last phase marks every phase and task complete. No tab
	// is selected then, so the last phase keeps the tablist's tab stop.
	const allDone = () => s.phase > phases.length;

	// The primitive reports the current step again when it is chosen, so
	// that choice folds or unfolds the phase instead of selecting it.
	function selectPhase(next) {
		if (next === s.phase) {
			s.open = !s.open;
			return;
		}
		s.phase = next;
		s.task = 1;
		s.open = true;
	}

	// Previous and Next walk every task in order and open the phase they
	// land in. The pressed button disables itself at either end, so focus
	// moves to its partner.
	function goTo(toPhase, toTask) {
		s.phase = toPhase;
		s.task = toTask;
		s.open = true;
		if (toPhase === 1 && toTask === 1) nextRef.current?.focus();
		if (toPhase > phases.length) prevRef.current?.focus();
	}
	function goPrevious() {
		if (s.task > 1) goTo(s.phase, s.task - 1);else goTo(s.phase - 1, phases[s.phase - 2].tasks.length);
	}
	function goNext() {
		if (s.task < phases[s.phase - 1].tasks.length) goTo(s.phase, s.task + 1);else goTo(s.phase + 1, 1);
	}
	return Stepper({
		value: () => s.phase,
		onValueChange: selectPhase,
		orientation: "vertical",
		indicators: {
			completed
		},
		class: "@container mx-auto w-full max-w-lg",
		"aria-label": "Ticket resolution"
	}, el("div", {
		class: "flex flex-col gap-6 @md:flex-row @md:items-start"
	}, StepperNav({
		class: "w-full max-w-60 shrink-0 gap-2"
	}, phases.map((item, index) => {
		const step = index + 1;
		const expanded = () => s.open && step === s.phase;
		const tasksId = `${id}-tasks-${step}`;
		// A phase folding away after another became current reads as all
		// done or all pending, never as the live task, and ignores clicks.
		const progress = () => (step === s.phase ? s.task : step < s.phase ? item.tasks.length + 1 : 0);
		return StepperItem({
			step: step,
			class: "items-stretch"
		}, Collapsible({
			open: expanded
		}, Frame({
			class: () => cn("gap-0 overflow-hidden p-2 transition-colors duration-200", !expanded() && "-m-px border-transparent bg-transparent")
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === phases.length ? 0 : undefined),
			id: `${id}-phase-${step}`,
			"aria-controls": () => (expanded() ? tasksId : undefined),
			"aria-expanded": () => String(expanded()),
			onkeyup: event => {
				if (event.key === " ") event.preventDefault();
			},
			class: "relative gap-2 text-start after:absolute after:-inset-2"
		}, StepperIndicator({
			class: "border-border bg-muted/50 text-muted-foreground data-[state=active]:border-ring/50 data-[state=active]:text-foreground data-[state=completed]:border-success data-[state=completed]:bg-success/10 data-[state=completed]:text-success size-4.5 border leading-none font-medium data-[state=active]:bg-transparent"
		}, step), StepperTitle({
			class: "data-[state=inactive]:text-muted-foreground min-w-0 flex-1 truncate leading-5"
		}, item.title), () => step < s.phase && el("span", {
			class: "sr-only"
		}, ", completed"), lucideIcon("chevron-right", ChevronRight, {
			class: () => cn("size-3.5 shrink-0 transition-transform", expanded() ? "text-foreground rotate-90" : "text-ring rtl:rotate-180"),
			"aria-hidden": "true"
		})), CollapsibleContent({
			id: tasksId,
			class: "-mx-2 h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
		}, Stepper({
			value: progress,
			// Only the current phase takes a choice (React passes no handler
			// to the others, so their controlled value stays put).
			onValueChange: value => {
				if (step === s.phase) s.task = value;
			},
			orientation: "vertical",
			indicators: taskIndicators,
			class: "mt-2.5",
			"aria-label": `${item.title} tasks`
		}, StepperNav({
			class: "w-full"
		}, item.tasks.map((label, taskIndex) => {
			const taskStep = taskIndex + 1;
			const status = () => (taskStep < progress() ? ", completed" : taskStep === progress() ? ", in progress" : null);
			return StepperItem({
				step: taskStep,
				loading: true,
				class: "items-stretch"
			}, StepperTrigger({
				id: `${id}-task-${step}-${taskStep}`,
				"aria-controls": panelId,
				class: "data-[state=active]:bg-background relative h-7 gap-2 rounded-none ps-7.5 pe-2 text-start before:absolute before:inset-y-1.25 before:start-0 before:w-0.75 before:rounded-e-full focus-visible:ring-inset data-[state=active]:before:bg-blue-500"
			}, StepperIndicator({
				class: "text-ring/60 data-[state=completed]:border-success data-[state=completed]:bg-success/10 data-[state=completed]:text-success size-3.5 bg-transparent data-[state=active]:bg-transparent data-[state=completed]:border"
			}), StepperTitle({
				class: "data-[state=inactive]:text-muted-foreground min-w-0 flex-1 truncate leading-5"
			}, label), when(status, () => el("span", {
				class: "sr-only"
			}, status))));
		})))))));
	})), Separator({
		"aria-hidden": "true",
		class: "@md:hidden"
	}), Separator({
		"aria-hidden": "true",
		orientation: "vertical",
		class: "hidden @md:block"
	}), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-3 px-2 text-start @md:px-0 @md:pt-2"
	}, StepperPanel(phases.map((item, index) => StepperContent({
		value: index + 1
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, item.title, ", task ", () => s.task, " of ", item.tasks.length), el("p", {
		class: "text-sm font-medium"
	}, () => item.tasks[s.task - 1])))), StepperContent({
		value: phases.length + 1
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", phases.length, " phases done"), el("p", {
		class: "text-sm font-medium"
	}, "Ticket resolved")))), el("div", {
		class: "flex justify-start gap-2"
	}, prevRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: atStart,
		onclick: goPrevious
	}, "Previous"), nextRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: allDone,
		onclick: goNext
	}, "Next")))));
}
