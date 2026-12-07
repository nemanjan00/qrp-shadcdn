// Ported from ReUI's c-stepper-29 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, onDispose } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Registration",
	description: "Account created and start date confirmed."
}, {
	title: "Paperwork",
	description: "Tax forms, direct deposit and ID checked."
}, {
	title: "Store Tour",
	description: "Walk the floor and stockroom with your manager."
}, {
	title: "Job Training",
	description: "Register, returns and safety modules, about 2 hours."
}, {
	title: "First Shift",
	description: "Saturday from 9:00 AM, paired with a team buddy."
}];

// The design draws the 10px check with a 1.4px line: 3.36 on a 24-unit grid.
// stroke-[3.36] repeats it as CSS, which beats the svg's own stroke-width
// attribute, so the weight holds where a wrapper does not forward the prop.
const completed = lucideIcon("check", Check, {
	"stroke-width": 3.36,
	class: "size-2.5 stroke-[3.36]",
	"aria-hidden": "true"
});

// pathLength counts the circle as 28 units, so the 3:1 dash pattern closes
// in seven even dashes instead of leaving a stub at the seam.
function DashedRing({
	spin = false
} = {}) {
	return el("svg", {
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		class: cn("size-4", spin && "motion-safe:animate-spin")
	}, el("circle", {
		cx: "8",
		cy: "8",
		r: "4.5",
		stroke: "currentColor",
		"stroke-width": "1.6",
		"stroke-dasharray": "3 1",
		pathLength: 28
	}));
}
const indicators = {
	completed,
	inactive: DashedRing(),
	loading: DashedRing({
		spin: true
	})
};
export default function Pattern() {
	const s = state({
		current: 3
	});
	const prevRef = { current: null };
	const nextRef = { current: null };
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
		if (step === 1) nextRef.current?.focus();
		if (step > steps.length) prevRef.current?.focus();
	}
	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		indicators: indicators,
		class: "flex max-w-200 flex-col gap-6",
		"aria-label": "New hire onboarding"
	}, followRow(el("div", {
		class: "@container relative -mx-1 -my-2 overflow-x-auto p-2"
	}, StepperNav({
		class: "min-w-max gap-1"
	}, steps.map((item, index) => {
		const step = index + 1;

		// The primitive shows loading on the active step only, so every
		// step carries the flag and the ring spins on the current one.
		return StepperItem({
			step: step,
			loading: true,
			class: "gap-1.5"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "-m-1 gap-1.5 p-1"
		}, StepperIndicator({
			class: "bg-ring/20 text-ring/50 size-4 data-[state=active]:bg-blue-500 data-[state=active]:text-white data-[state=completed]:bg-blue-500 data-[state=completed]:text-white"
		}), StepperTitle({
			class: "data-[state=inactive]:text-muted-foreground whitespace-nowrap @max-2xl:not-data-[state=active]:sr-only"
		}, item.title), () => step < s.current && el("span", {
			class: "sr-only"
		}, ", completed")), step < steps.length && StepperSeparator({
			class: "to-ring/20 data-[state=inactive]:from-ring/20 m-0 min-w-6 bg-transparent bg-linear-to-r from-blue-500 data-[state=completed]:to-blue-500 rtl:bg-linear-to-l"
		}));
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
	}, "Onboarding complete"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Welcome to the team.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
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
	}, "Next"))));
}
