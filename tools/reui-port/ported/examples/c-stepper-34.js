// Ported from ReUI's c-stepper-34 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Frame } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, CircleDashed, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Intake",
	description: "Brief, scope and deadline logged from the request."
}, {
	title: "Structure",
	description: "Sections outlined, each with a named owner."
}, {
	title: "Draft",
	description: "A first pass of every section is shared."
}, {
	title: "Internal check",
	description: "Legal and finance are reviewing pricing and terms."
}, {
	title: "Negotiate",
	description: "Open terms settled with the client's procurement."
}, {
	title: "Package",
	description: "Final proposal exported, signed and sent."
}];
const indicators = {
	completed: lucideIcon("check", Check, {
		class: "size-3.5",
		"aria-hidden": "true"
	}),
	inactive: lucideIcon("circle-dashed", CircleDashed, {
		class: "size-3.5",
		"aria-hidden": "true"
	}),
	loading: lucideIcon("loader-circle", LoaderCircle, {
		class: "size-3.5 motion-safe:animate-spin",
		"aria-hidden": "true"
	})
};

// A chevron cut from its box: --notch bites into the start edge and --arrow
// points out of the end edge, and --stretch scales both (as --n and --a) for a
// taller copy whose edges stay parallel. Every corner is rounded as in the
// design, so the clip traces each with three points on its curve; an end with
// no depth collapses them onto a straight edge. The shape mirrors whole in
// RTL, so its corners and everything inside it use physical sides.
function Chevron({
	class: className,
	...props
} = {}, ...children) {
	return el("span", {
		"aria-hidden": "true",
		class: cn("absolute -z-10 [--a:calc(var(--arrow)*var(--stretch,1))] [--n:calc(var(--notch)*var(--stretch,1))] [clip-path:polygon(calc(var(--n)*0.28)_0,calc(100%_-_var(--a)*1.268)_0,calc(100%_-_var(--a)*1.032)_calc(var(--a)*0.059),calc(100%_-_var(--a)*0.852)_calc(var(--a)*0.223),calc(100%_-_var(--a)*0.185)_calc(50%_-_var(--a)*0.277),calc(100%_-_var(--a)*0.101)_50%,calc(100%_-_var(--a)*0.185)_calc(50%_+_var(--a)*0.277),calc(100%_-_var(--a)*0.852)_calc(100%_-_var(--a)*0.223),calc(100%_-_var(--a)*1.032)_calc(100%_-_var(--a)*0.059),calc(100%_-_var(--a)*1.268)_100%,calc(var(--n)*0.28)_100%,calc(var(--n)*0.148)_calc(100%_-_var(--n)*0.079),calc(var(--n)*0.155)_calc(100%_-_var(--n)*0.233),calc(var(--n)*0.815)_calc(50%_+_var(--n)*0.277),calc(var(--n)*0.899)_50%,calc(var(--n)*0.815)_calc(50%_-_var(--n)*0.277),calc(var(--n)*0.155)_calc(var(--n)*0.233),calc(var(--n)*0.148)_calc(var(--n)*0.079))] rtl:-scale-x-100", className),
		...props
	}, ...children);
}

// The notch and arrow sides traced from the design, stroked 2px wide on the
// clip line: the clip keeps the inner 1px, the weight of the border they
// meet. That border insets the outline's padding box, so each side reaches
// 1px past it at both ends.
const edges = {
	notch: "M12 0H2.24C1.28 0 .71 1.07 1.24 1.87L6.52 9.78C7.42 11.12 7.42 12.88 6.52 14.22L1.24 22.13C.71 22.93 1.28 24 2.24 24H12",
	arrow: "M0 0H1.86C3.2 0 4.45.67 5.19 1.78L10.52 9.78C11.42 11.12 11.42 12.88 10.52 14.22L5.19 22.22C4.45 23.33 3.2 24 1.86 24H0"
};
function Edge({
	side,
	class: className
} = {}) {
	return el("svg", {
		viewBox: "0 0 12 24",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": 2,
		class: cn("absolute -top-px h-[calc(100%+2px)] w-3 overflow-visible", className)
	}, el("path", {
		d: edges[side]
	}));
}
export default function Pattern() {
	const s = state({
		current: 4
	});
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > steps.length;

	// Past the collapsed width (many steps in a small box) the row scrolls, so
	// the current step comes back into view when it changes or the row resizes,
	// and a tab comes into view when focus lands on it (the browser leaves a
	// half-hidden one where it is). Only the row scrolls, never the page.
	const followRow = row => {
		const reveal = tab => {
			if (!tab) return;
			const box = row.getBoundingClientRect();
			const {
				left,
				right
			} = tab.getBoundingClientRect();
			if (left < box.left || right > box.right) {
				row.scrollLeft += (left + right - box.left - box.right) / 2;
			}
		};
		const onFocus = event => reveal(event.target.closest("[role=\"tab\"]"));
		const observer = new ResizeObserver(() => reveal(row.querySelector("[aria-selected=\"true\"]")));
		observer.observe(row);
		row.addEventListener("focusin", onFocus);
		// React re-runs this on every step change and a fresh observer reports
		// the row's size at once, so the selected tab comes back into view.
		effect(() => {
			s.current;
			requestAnimationFrame(() => reveal(row.querySelector("[aria-selected=\"true\"]")));
		});
		onDispose(() => {
			observer.disconnect();
			row.removeEventListener("focusin", onFocus);
		});
		return row;
	};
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
		indicators: indicators,
		class: "flex w-full flex-col items-center gap-6",
		"aria-label": "Proposal plan"
	}, followRow(Frame({
		variant: "inverse",
		class: "border-input/50 @container relative w-full flex-row overflow-x-auto rounded-[min(var(--frame-radius),var(--radius-sm))] [--frame-gap:--spacing(0.5)] [--frame-panel-radius:min(var(--frame-radius),var(--radius-sm)_-_2px)] [--frame-px:--spacing(0.5)] [--frame-py:--spacing(0.5)]"
	}, el("span", {
		class: "bg-input/60 text-muted-foreground flex shrink-0 items-center rounded-(--frame-panel-radius) px-1.5 text-xs font-medium whitespace-nowrap uppercase tabular-nums"
	}, "Plan ", () => s.current - 1, "/", steps.length), StepperNav({
		class: "min-w-max flex-1 gap-0.5"
	}, steps.map((item, index) => {
		const step = index + 1;

		// The primitive shows loading on the active step only, so every
		// step carries the flag and the spinner follows the selection.
		// Folded steps hug their icon and the current one takes the rest;
		// once every label is folded they share the width again.
		return StepperItem({
			step: step,
			loading: true,
			class: "flex-1 @max-3xl:not-data-[state=active]:flex-none @max-sm:not-data-[state=active]:flex-1"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "text-muted-foreground data-[state=completed]:text-success-foreground dark:data-[state=completed]:text-success relative isolate h-6 flex-1 gap-1.5 ps-1.5 pe-4 [--arrow:--spacing(2)] [--notch:--spacing(2)] group-first/step:ps-2 group-first/step:[--notch:0px] group-last/step:pe-2.5 group-last/step:[--arrow:0px] focus-visible:ring-0 data-[state=active]:text-blue-900 dark:data-[state=active]:text-blue-400"
		}, Chevron({
			class: "bg-ring/50 -inset-y-0.5 -start-[calc(var(--notch)*var(--stretch)+--spacing(0.5))] -end-0.5 hidden [--stretch:7/6] group-first/step:rounded-l-[calc(var(--frame-panel-radius)+--spacing(0.5))] group-last/step:rounded-r-[calc(var(--frame-panel-radius)+--spacing(0.5))] in-focus-visible:block"
		}), Chevron({
			class: "bg-background after:bg-input/40 group-data-[state=completed]/step:after:bg-success/10 inset-y-0 -start-(--notch) end-0 group-first/step:rounded-l-(--frame-panel-radius) group-last/step:rounded-r-(--frame-panel-radius) after:absolute after:inset-0 after:rounded-[inherit] group-data-[state=active]/step:after:bg-blue-500/20"
		}, el("span", {
			class: "group-data-[state=completed]/step:text-success absolute inset-0 rounded-[inherit] border-y border-current opacity-0 group-first/step:border-l group-last/step:border-r group-data-[state=active]/step:text-blue-500 group-data-[state=active]/step:opacity-10 group-data-[state=completed]/step:opacity-15"
		}, Edge({
			side: "notch",
			class: "left-0 group-first/step:hidden"
		}), Edge({
			side: "arrow",
			class: "right-0 group-last/step:hidden"
		}))), StepperIndicator({
			class: "size-3.5 bg-transparent text-current data-[state=active]:bg-transparent data-[state=active]:text-current data-[state=completed]:bg-transparent data-[state=completed]:text-current"
		}), StepperTitle({
			class: "whitespace-nowrap @max-3xl:not-data-[state=active]:sr-only @max-sm:sr-only"
		}, item.title), when(() => step < s.current, () => el("span", {
			class: "sr-only"
		}, ", completed"))));
	})))), StepperPanel({
		class: "text-center"
	}, steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "Step ", index + 1, " of ", steps.length), el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, item.description))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", steps.length, " steps done"), el("p", {
		class: "text-sm font-medium"
	}, "Proposal ready"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "The package is ready to send to the client.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton)));
}
