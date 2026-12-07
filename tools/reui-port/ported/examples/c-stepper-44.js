// Ported from ReUI's c-stepper-44 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, untracked } from "@nemanjan00/qrp";
import { Button, Collapsible, CollapsibleContent, Separator, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger, useStepItem } from "@nemanjan00/qrp-shadcdn/reui";
import { Check, CircleDashed } from "lucide";
import { lucideIcon } from "../lib/lucide.js";

// React's useId: an id unique to each rendered instance.
let ids = 0;
const useId = () => `c-stepper-44-${++ids}`;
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

// Every task in reading order, so Previous and Next walk straight across
// phase boundaries, then one stop past the final phase, where every phase
// and task reads complete.
const sequence = [...phases.flatMap((phase, index) => phase.tasks.map((_, taskIndex) => ({
	phase: index + 1,
	task: taskIndex + 1
}))), {
	phase: phases.length + 1,
	task: 1
}];

// The design draws its icons with a 1.2px line: 2.88 on the 24-unit grid of
// the 10px check, 1.44 on the 20px dashed circle. The *:stroke class repeats
// it on the paths, so the weight holds where a wrapper drops the prop.
function Completed({
	class: className
} = {}) {
	return el("span", {
		class: cn("border-success bg-success/10 text-success flex items-center justify-center rounded-full border", className)
	}, lucideIcon("check", Check, {
		"stroke-width": 2.88,
		class: "size-2.5 *:stroke-[2.88]",
		"aria-hidden": "true"
	}));
}
function Pending({
	class: className,
	strokeWidth
} = {}) {
	// lucide-react falls back to its 2px stroke when strokeWidth is undefined.
	return lucideIcon("circle-dashed", CircleDashed, {
		"stroke-width": strokeWidth === undefined ? "2" : strokeWidth,
		class: cn("text-ring/60", className),
		"aria-hidden": "true"
	});
}

// A repeating conic mask cuts the track into dashes at the drawn 3:1 rhythm,
// and a blue-500 arc (the theme has no blue token) spins over it.
function Running({
	class: className,
	track,
	arc
} = {}) {
	return el("span", {
		class: cn("relative block", className)
	}, el("span", {
		class: cn("border-ring/60 absolute inset-0 rounded-full border-[1.2px]", track)
	}), el("span", {
		class: cn("absolute inset-0 rounded-full border-[1.2px] border-blue-500 motion-safe:animate-spin", arc)
	}));
}

// 16 dashes fit the 22px phase ring and 9 the 13px task ring, and each arc
// keeps its drawn sweep.
const phaseIndicators = {
	completed: Completed({
		class: "size-5"
	}),
	inactive: Pending({
		class: "size-5 *:stroke-[1.44]",
		strokeWidth: 1.44
	}),
	loading: Running({
		class: "size-5.5",
		track: "mask-[repeating-conic-gradient(#000_0_16.875deg,transparent_0_22.5deg)]",
		arc: "mask-[conic-gradient(from_-17deg,#000_152deg,transparent_0)]"
	})
};
const taskIndicators = {
	completed: Completed({
		class: "size-3.5"
	}),
	inactive: Pending({
		class: "size-3.5"
	}),
	loading: Running({
		class: "size-3.25",
		track: "mask-[repeating-conic-gradient(#000_0_30deg,transparent_0_40deg)]",
		arc: "mask-[conic-gradient(from_-28deg,#000_140deg,transparent_0)]"
	})
};

// The rails are drawn in pieces that stop 2px short of each indicator, the
// gap the design cuts with a white ring. A painted ring would show as a halo
// on any surface that is not exactly the page background. The pieces cross
// the corners of each trigger's box, so they let clicks through.
const phaseSegment = "bg-input pointer-events-none absolute end-3 w-[1.2px] translate-x-1/2 rounded-full rtl:-translate-x-1/2";
const taskSegment = "bg-input pointer-events-none absolute end-2.25 w-px translate-x-1/2 rounded-full rtl:-translate-x-1/2";
const indicator = "bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent";
const stepTitle = "data-[state=inactive]:text-muted-foreground whitespace-nowrap";

// Reads the enclosing item's state, so what is announced cannot drift from
// the data-state the trigger is styled by.
// useStepItem() reads the item a node sits in, so the status hangs off a
// comment that marks its place and its span comes and goes right after it.
function StepStatus() {
	const anchor = document.createComment("step-status");
	const span = el("span", {
		class: "sr-only"
	});
	effect(() => {
		const item = useStepItem(anchor);
		const status = item ? item.state() : "inactive";
		untracked(() => {
			if (status === "inactive" || !anchor.parentNode) {
				span.remove();
				return;
			}
			span.textContent = status === "completed" ? ", completed" : ", in progress";
			if (span.previousSibling !== anchor) anchor.after(span);
		});
	});
	return anchor;
}
export default function Pattern() {
	const id = useId();
	const s = state({
		current: 3,
		task: 3
	});
	const prevRef = { current: null };
	const nextRef = { current: null };
	const panelId = `${id}-panel`;
	const position = () => sequence.findIndex(stop => stop.phase === s.current && stop.task === s.task);
	const last = sequence.length - 1;
	// No tab is selected once every phase is done, so the last phase keeps
	// the tablist's tab stop.
	const allDone = () => s.current > phases.length;

	// Reselecting the current phase keeps its progress; a newly chosen one
	// starts on its first task.
	function selectPhase(next) {
		if (next === s.current) return;
		s.current = next;
		s.task = 1;
	}

	// Crossing into a neighboring phase opens it on its first or last task.
	function goTo(next) {
		s.current = sequence[next].phase;
		s.task = sequence[next].task;
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
		if (next === 0) nextRef.current?.focus();
		if (next === last) prevRef.current?.focus();
	}

	// Side by side from 28rem, which leaves 11rem beside the 15rem stepper for
	// the text and the Previous and Next row. Below that the content stacks
	// under the stepper, end-aligned with its phase titles.
	return Stepper({
		value: () => s.current,
		onValueChange: selectPhase,
		orientation: "vertical",
		indicators: phaseIndicators,
		class: "@container mx-auto max-w-lg",
		"aria-label": "Ticket resolution"
	}, el("div", {
		class: "mx-auto flex max-w-60 flex-col gap-6 @md:max-w-none @md:flex-row @md:items-start"
	}, StepperNav({
		class: "flex @md:w-60 @md:shrink-0"
	}, phases.map((phase, index) => {
		const step = index + 1;
		const active = () => step === s.current;
		// A phase folding away shows its tasks all done or all pending,
		// never the live one, and ignores clicks on them.
		const progress = () => (active() ? s.task : step < s.current ? phase.tasks.length + 1 : 0);

		// The primitive shows loading on the active step only, so every
		// step carries the flag and the spinner follows the selection. A
		// min height rather than padding holds the drawn 61px pitch, so an
		// opening phase grows out of it without a jump.
		return StepperItem({
			step: step,
			loading: true,
			class: "relative min-h-15.25 items-end justify-start last:min-h-0"
		}, el("span", {
			"aria-hidden": "true",
			class: () => cn(phaseSegment, "top-0", active() ? "h-1.25" : "h-1.5")
		}), el("span", {
			"aria-hidden": "true",
			class: () => cn(phaseSegment, "bottom-0", active() ? "top-7.75" : "top-7.5")
		}), StepperTrigger({
			tabIndex: () => (allDone() && step === phases.length ? 0 : undefined),
			id: `${id}-phase-${step}`,
			"aria-controls": panelId,
			class: "gap-2 text-end"
		}, el("span", {
			class: "flex flex-col"
		}, StepperTitle({
			class: cn(stepTitle, "leading-5")
		}, phase.title), StepperDescription({
			class: "text-xs"
		}, "Step ", step)), StepStatus(), StepperIndicator({
			class: indicator
		})), Collapsible({
			open: active
		}, CollapsibleContent({
			class: "h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none"
		}, Stepper({
			value: progress,
			// Only the open phase takes a choice (React passes no handler to the
			// others, so their controlled value stays put).
			onValueChange: value => {
				if (active()) s.task = value;
			},
			orientation: "vertical",
			indicators: taskIndicators,
			"aria-label": `${phase.title} tasks`
		}, StepperNav({
			class: "ms-1 me-7.5 mt-2 mb-2.5"
		}, phase.tasks.map((label, taskIndex) => {
			const taskStep = taskIndex + 1;
			return StepperItem({
				step: taskStep,
				loading: true,
				class: "relative items-end"
			}, taskIndex > 0 && el("span", {
				"aria-hidden": "true",
				class: cn(taskSegment, "top-0 h-1.5")
			}), taskStep < phase.tasks.length && el("span", {
				"aria-hidden": "true",
				class: cn(taskSegment, "top-6 bottom-0")
			}), StepperTrigger({
				id: `${id}-task-${step}-${taskStep}`,
				"aria-controls": panelId,
				class: "min-h-7.5 gap-1.5 text-end"
			}, StepperTitle({
				class: cn(stepTitle, "font-normal")
			}, label), StepStatus(), StepperIndicator({
				class: cn(indicator, "size-4.5")
			})));
		}))))));
	})), Separator({
		"aria-hidden": "true",
		class: "@md:hidden"
	}), Separator({
		"aria-hidden": "true",
		orientation: "vertical",
		class: "hidden @md:block"
	}), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-3 pe-8 text-end @md:pe-0 @md:text-start"
	}, StepperPanel(phases.map((phase, index) => StepperContent({
		value: index + 1
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "Task ", () => s.task, " of ", phase.tasks.length), el("p", {
		class: "text-sm font-medium"
	}, () => phase.tasks[s.task - 1]), el("p", {
		class: "text-muted-foreground text-sm"
	}, phase.title)))), StepperContent({
		value: phases.length + 1
	}, el("div", {
		id: panelId
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", phases.length, " phases done"), el("p", {
		class: "text-sm font-medium"
	}, "Ticket resolved"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Every task is complete.")))), el("div", {
		class: "flex justify-end gap-2 @md:justify-start"
	}, prevRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: () => position() === 0,
		onclick: () => goTo(position() - 1)
	}, "Previous"), nextRef.current = Button({
		variant: "outline",
		size: "sm",
		disabled: () => position() === last,
		onclick: () => goTo(position() + 1)
	}, "Next")))));
}
