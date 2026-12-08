// Ported from ReUI's c-stepper-31 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onDispose, state, when } from "@nemanjan00/qrp";
import { Button } from "@nemanjan00/qrp-shadcdn";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Stepper, StepperContent, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { ChevronRight, ClipboardCheck, ListChecks, ScrollText, Workflow } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Choose Resolution",
	detail: "Pick a fix: roll back, scale out or patch forward.",
	icon: lucideIcon("list-checks", ListChecks, {})
}, {
	title: "Execute Resolution",
	detail: "Rolling back api-gateway to v2.14.1 across 6 pods.",
	icon: lucideIcon("workflow", Workflow, {})
}, {
	title: "Verify Outcome",
	detail: "Watching error rate and p95 latency for 10 minutes.",
	icon: lucideIcon("clipboard-check", ClipboardCheck, {})
}, {
	title: "Resolution Summary",
	detail: "Timeline, root cause and follow-ups for the postmortem.",
	icon: lucideIcon("scroll-text", ScrollText, {})
}];
export default function Pattern() {
	const s = state({
		current: 2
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
		class: "flex max-w-4xl flex-col gap-6",
		"aria-label": "Incident resolution"
	}, followRow(el("div", {
		class: "@container relative -m-1 overflow-x-auto p-1"
	}, StepperNav({
		class: "flex min-w-max justify-center gap-4"
	}, steps.map((item, index) => {
		const step = index + 1;

		// Steps hug their content with 16px either side of each chevron,
		// as drawn, instead of the primitive's flex-1 spread.
		return StepperItem({
			step: step,
			class: "gap-4 not-last:flex-none"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "gap-2 focus-visible:ring-0"
		}, StepperIndicator({
			class: "size-8.5 overflow-visible bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		}, IconTile({
			variant: "frame",
			size: "sm",
			class: "bg-input/40 text-ring/80 after:bg-background after:border-ring/30 in-focus-visible:ring-ring/50 group-data-[state=active]/step:bg-input/60 group-data-[state=active]/step:text-foreground group-data-[state=completed]/step:bg-success/20 group-data-[state=completed]/step:after:bg-success border-transparent [--icon-tile-icon-size:--spacing(3.5)] [--icon-tile-size:--spacing(8.5)] group-data-[state=completed]/step:text-white after:shadow-sm group-data-[state=completed]/step:after:border-white/8 in-focus-visible:ring-3",
			"aria-hidden": "true"
		}, item.icon)), el("div", {
			class: "flex flex-col gap-1 text-start whitespace-nowrap @max-4xl:sr-only"
		}, StepperTitle({
			class: "data-[state=inactive]:text-muted-foreground"
		}, item.title), StepperDescription({
			class: "text-xs"
		}, "Step ", step), when(() => step < s.current, () => el("span", {
			class: "sr-only"
		}, ", completed")))), step < steps.length && lucideIcon("chevron-right", ChevronRight, {
			class: "text-ring/80 size-3.5 shrink-0 rtl:rotate-180",
			"aria-hidden": "true"
		}));
	})))), StepperPanel({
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
	}, "The postmortem is filed and the incident closed.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton)));
}
