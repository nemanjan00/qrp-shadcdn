// Ported from ReUI's c-stepper-38 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { effect, el, onDispose, state, when } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { Stepper, StepperContent, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { CircleCheck, CircleDashed, PackageCheck, Plane, PlaneTakeoff, ScanLine, Send } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const steps = [{
	title: "Order Placed",
	summary: "Payment confirmed and the order sent to the warehouse.",
	icon: lucideIcon("package-check", PackageCheck, {
		class: "size-4",
		"aria-hidden": "true"
	})
}, {
	title: "Processing",
	summary: "Items picked, packed and labelled at the Rotterdam hub.",
	icon: lucideIcon("circle-dashed", CircleDashed, {
		class: "size-4",
		"aria-hidden": "true"
	})
}, {
	title: "Dispatched",
	summary: "Handed to the carrier as 2 parcels under one waybill.",
	icon: lucideIcon("send", Send, {
		class: "size-4",
		"aria-hidden": "true"
	})
}, {
	title: "In Transit",
	summary: "Flying from Amsterdam to New York, landing in about 6 hours.",
	icon: lucideIcon("plane-takeoff", PlaneTakeoff, {
		class: "size-4",
		"aria-hidden": "true"
	})
}, {
	title: "Customs",
	summary: "Import clearance at JFK, usually done within a day.",
	icon: lucideIcon("scan-line", ScanLine, {
		class: "size-4",
		"aria-hidden": "true"
	})
}, {
	title: "Delivered",
	summary: "Expected at your door on Mar 7 before 18:00.",
	icon: lucideIcon("circle-check", CircleCheck, {
		class: "size-4",
		"aria-hidden": "true"
	})
}];

// 2x4px pill ticks on a 5.5px SVG tile, the design's pitch. mask-repeat:
// space keeps every tick whole and starts and ends each run 1.75px in, so two
// runs that meet keep the 3.5px gap.
const ticks = "bg-ring/40 mask-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220,0,5.5,4%22%3E%3Crect%20x=%221.75%22%20width=%222%22%20height=%224%22%20rx=%221%22/%3E%3C/svg%3E')] mask-size-[0.34375rem_100%] mask-repeat-space";

// A done step paints solid. The per-style radius outranks a plain class and
// would pinch every joint, so ! squares it.
const bar = `${ticks} m-0 rounded-none! group-data-[orientation=horizontal]/stepper-nav:h-1 data-[state=completed]:bg-success data-[state=completed]:mask-none`;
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
		class: "max-w-200",
		"aria-label": "Shipment tracking"
	}, followRow(el("div", {
		class: "@container relative -mx-1 overflow-x-auto px-1 pb-1"
	}, StepperNav({
		class: "min-w-max"
	}, steps.map((item, index) => {
		const step = index + 1;

		// Every step but the last grows by the same amount, which places
		// the labels exactly as justify-between would. The bar row holds
		// the bar over the label, then the run to the next label.
		return StepperItem({
			step: step,
			class: "grid grid-cols-[auto_1fr] grid-rows-[1.25rem_auto] not-last:flex-auto"
		}, () => step === s.current ? el("span", {
			"aria-hidden": "true",
			class: cn("grid items-center", step === steps.length ? "grid-cols-[1fr_auto]" : "grid-cols-[1fr_auto_1fr]")
		}, el("span", {
			class: "bg-success h-1 group-first/step:rounded-s-full"
		}), Badge({
			variant: "success",
			class: "px-0.75"
		}, lucideIcon("plane", Plane, {
			class: "size-3.5 rotate-45 rtl:-scale-x-100 rtl:-rotate-45"
		})), step < steps.length && el("span", {
			class: `${ticks} -ms-[0.109375rem] h-1`
		})) : StepperSeparator({
			class: `${bar} group-first/step:rounded-s-full! group-last/step:-me-[0.109375rem]`
		}), step < steps.length && StepperSeparator({
			class: bar
		}), StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "data-[state=inactive]:text-ring relative col-start-1 row-start-2 mt-2 gap-1.5 after:absolute after:-inset-1 @max-2xl:min-w-5.5 @max-2xl:justify-center"
		}, item.icon, StepperTitle({
			class: "data-[state=inactive]:text-muted-foreground whitespace-nowrap @max-2xl:sr-only"
		}, item.title), when(() => step < s.current, () => el("span", {
			class: "sr-only"
		}, ", done"))));
	})))), StepperPanel({
		class: "mt-6 text-center"
	}, steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, item.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, item.summary))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Delivered"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Both parcels arrived and the order is complete.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton)));
}
