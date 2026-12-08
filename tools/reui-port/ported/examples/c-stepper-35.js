// Ported from ReUI's c-stepper-35 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onDispose, state, when } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { Frame } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Check, CircleDashed, LoaderCircle } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Intake",
	description: "Collect the brief and key dates"
}, {
	title: "Structure",
	description: "Outline clauses and owners"
}, {
	title: "Draft",
	description: "Write the first full version"
}, {
	title: "Internal check",
	description: "Legal and finance review"
}, {
	title: "Negotiate",
	description: "Trade redlines with the counterparty"
}, {
	title: "Package",
	description: "Bundle and send the signed files"
}];

// The check and the spinner are drawn at 1.4px, so their strokes are raised
// from lucide's default (1px at 12px, 1.17px at 14px). The dashed circle
// keeps the default.
const indicators = {
	completed: lucideIcon("check", Check, {
		"stroke-width": 2.8,
		class: "size-3",
		"aria-hidden": "true"
	}),
	loading: lucideIcon("loader-circle", LoaderCircle, {
		"stroke-width": 2.4,
		class: "size-3.5 motion-safe:animate-spin",
		"aria-hidden": "true"
	}),
	inactive: lucideIcon("circle-dashed", CircleDashed, {
		class: "size-3.5",
		"aria-hidden": "true"
	})
};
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
		class: "flex w-full flex-col items-center",
		"aria-label": "Contract plan"
	}, Frame({
		variant: "inverse",
		class: "border-input/50 w-full rounded-[min(var(--frame-radius),var(--radius-sm))] [--frame-panel-radius:min(var(--frame-radius),var(--radius-sm)_-_2px)] [--frame-px:--spacing(1)] [--frame-py:--spacing(1)]"
	}, followRow(el("div", {
		class: "@container relative flex gap-0.5 overflow-x-auto rounded-(--frame-panel-radius)"
	}, el("span", {
		class: "bg-input text-foreground/70 flex shrink-0 items-center rounded-(--frame-panel-radius) px-1.5 text-xs font-medium whitespace-nowrap uppercase"
	}, "Plan ", () => s.current - 1, "/", steps.length), StepperNav({
		class: "min-w-max flex-1"
	}, steps.map((item, index) => {
		const step = index + 1;

		// The primitive shows loading on the active step only, so every
		// step carries the flag and the spinner follows the selection.
		// Pulled back 6px, each 8px notch wraps the previous arrow with
		// 2px between them. Folded steps hug their icon and the current
		// one takes the rest; once every label is folded they share the
		// width again.
		return StepperItem({
			step: step,
			loading: true,
			class: "flex-1 not-first:-ms-1.5 @max-3xl:not-data-[state=active]:flex-none @max-sm:not-data-[state=active]:flex-1"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "bg-input/40 text-muted-foreground data-[state=completed]:bg-input/60 data-[state=completed]:text-foreground/70 h-6 flex-1 rounded-none px-3 [--arrow:--spacing(2)] [--notch:--spacing(2)] [clip-path:polygon(calc(var(--notch)*0.28)_0,calc(100%_-_var(--arrow)*1.268)_0,calc(100%_-_var(--arrow)*1.032)_1.97%,calc(100%_-_var(--arrow)*0.852)_7.42%,calc(100%_-_var(--arrow)*0.185)_40.75%,calc(100%_-_var(--arrow)*0.101)_50%,calc(100%_-_var(--arrow)*0.185)_59.25%,calc(100%_-_var(--arrow)*0.852)_92.58%,calc(100%_-_var(--arrow)*1.032)_98.03%,calc(100%_-_var(--arrow)*1.268)_100%,calc(var(--notch)*0.28)_100%,calc(var(--notch)*0.148)_97.36%,calc(var(--notch)*0.155)_92.23%,calc(var(--notch)*0.815)_59.25%,calc(var(--notch)*0.899)_50%,calc(var(--notch)*0.815)_40.75%,calc(var(--notch)*0.155)_7.77%,calc(var(--notch)*0.148)_2.64%)] group-first/step:rounded-s-(--frame-panel-radius) group-first/step:ps-1 group-first/step:[--notch:0px] group-last/step:rounded-e-(--frame-panel-radius) group-last/step:ps-2.5 group-last/step:pe-1.5 group-last/step:[--arrow:0px] data-[state=active]:bg-blue-500/20 data-[state=active]:text-blue-900 rtl:[clip-path:polygon(calc(100%_-_var(--notch)*0.28)_0,calc(var(--arrow)*1.268)_0,calc(var(--arrow)*1.032)_1.97%,calc(var(--arrow)*0.852)_7.42%,calc(var(--arrow)*0.185)_40.75%,calc(var(--arrow)*0.101)_50%,calc(var(--arrow)*0.185)_59.25%,calc(var(--arrow)*0.852)_92.58%,calc(var(--arrow)*1.032)_98.03%,calc(var(--arrow)*1.268)_100%,calc(100%_-_var(--notch)*0.28)_100%,calc(100%_-_var(--notch)*0.148)_97.36%,calc(100%_-_var(--notch)*0.155)_92.23%,calc(100%_-_var(--notch)*0.815)_59.25%,calc(100%_-_var(--notch)*0.899)_50%,calc(100%_-_var(--notch)*0.815)_40.75%,calc(100%_-_var(--notch)*0.155)_7.77%,calc(100%_-_var(--notch)*0.148)_2.64%)] dark:data-[state=active]:text-blue-400"
		}, el("span", {
			class: "ring-ring flex items-center gap-1 rounded-full px-1 py-0.5 group-last/step:gap-1.5 in-focus-visible:ring-2"
		}, StepperIndicator({
			class: "size-3.5 bg-transparent text-current data-[state=active]:bg-transparent data-[state=active]:text-current data-[state=completed]:size-3 data-[state=completed]:bg-transparent data-[state=completed]:text-current"
		}), StepperTitle({
			class: "whitespace-nowrap @max-3xl:not-data-[state=active]:sr-only @max-sm:sr-only"
		}, item.title), when(() => step <= s.current, () => el("span", {
			class: "sr-only"
		}, () => step < s.current ? ", done" : ", in progress")))));
	}))))), StepperPanel({
		class: "mt-6 text-center"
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
	}, "Contract ready"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Every step is done and the contract is ready to sign.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton)));
}
