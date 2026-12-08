// Ported from ReUI's c-stepper-30 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, onDispose, when } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Flag, Fuel, Moon, PackagePlus, Sun, Truck } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
// A DOM node has one parent, so the shared icons are made per use.
const moon = () => lucideIcon("moon", Moon, {});
const sun = () => lucideIcon("sun", Sun, {});
const stops = [{
	title: "Pickup",
	place: "Memphis, TN",
	km: "0",
	note: "24 pallets loaded and sealed, westbound on I-40.",
	icon: () => lucideIcon("package-plus", PackagePlus, {})
}, {
	title: "Overnight rest",
	place: "Amarillo, TX",
	km: "1,155",
	note: "8 hours in the sleeper berth before the next shift.",
	icon: moon,
	rest: "8H"
}, {
	title: "Back on the road",
	place: "Amarillo, TX",
	km: "1,155",
	note: "A fresh 11-hour driving window, 1,735 km to go.",
	icon: sun
}, {
	title: "Fuel stop",
	place: "Gallup, NM",
	km: "1,840",
	note: "Refueled with 410 L of diesel and checked the tires.",
	icon: () => lucideIcon("fuel", Fuel, {})
}, {
	title: "Overnight rest",
	place: "Kingman, AZ",
	km: "2,375",
	note: "8 hours in the sleeper berth, 515 km from delivery.",
	icon: moon,
	rest: "8H"
}, {
	title: "Back on the road",
	place: "Kingman, AZ",
	km: "2,375",
	note: "On I-40 to Barstow, then I-15 into Los Angeles.",
	icon: sun
}, {
	title: "Delivery",
	place: "Los Angeles, CA",
	km: "2,890",
	note: "Signed for at dock 4 by the receiving clerk.",
	icon: () => lucideIcon("flag", Flag, {})
}];

// A gradient cut into 2x6px pill bars by a 6px SVG mask tile, spaced edge to
// edge by mask-repeat: space so no bar is ever clipped. The -2px margins land
// the first and last bar flush with the 4px margins around the leg.
function Leg({
	rest,
	live
} = {}) {
	return el("div", {
		class: "relative mx-1 flex min-w-3 flex-1 items-center self-stretch"
	}, StepperSeparator({
		class: "from-input/80 to-input/80 data-[state=active]:from-success/24 data-[state=active]:to-success/80 -mx-0.5 bg-transparent bg-linear-to-r mask-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220,0,6,6%22%3E%3Crect%20x=%222%22%20width=%222%22%20height=%226%22%20rx=%221%22/%3E%3C/svg%3E')] mask-size-[0.375rem_100%] mask-repeat-space group-data-[orientation=horizontal]/stepper-nav:h-1.5 rtl:bg-linear-to-l"
	}), rest && Badge({
		variant: "invert",
		class: "pointer-events-none absolute inset-0 m-auto @max-xl:hidden",
		"aria-hidden": "true"
	}, rest), when(live, () => Badge({
		variant: "success",
		class: cn("pointer-events-none absolute inset-x-0 mx-auto", rest ? "-top-4.5" : "-top-3.5"),
		"aria-hidden": "true"
	}, lucideIcon("truck", Truck, {
		class: "rtl:-scale-x-100"
	}))));
}
export default function Pattern() {
	const s = state({
		current: 6
	});
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > stops.length;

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
		if (step > stops.length) prevButton.focus();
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
		class: "w-full max-w-200",
		"aria-label": "Freight route"
	}, followRow(el("div", {
		class: "@container relative -mx-1 overflow-x-auto px-1 pt-4.5 pb-1"
	}, StepperNav({
		class: "min-w-max"
	}, stops.map((stop, index) => {
		const step = index + 1;
		const last = step === stops.length;
		const active = () => step === s.current;

		// Each stop owns the leg that follows it, so the active stop's
		// leg is the live one. Rest stops keep a fixed 32px leg.
		return StepperItem({
			step: step,
			class: cn(stop.rest && "@xl:w-17.5 @xl:not-last:flex-none")
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === stops.length ? 0 : undefined),
			"aria-label": `${stop.title}, ${stop.place}`
		}, StepperIndicator({
			class: "border-input/50 size-7.5 border bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		}, IconTile({
			variant: "solid",
			size: "xs",
			radius: "full",
			class: () => cn("bg-input text-foreground [--icon-tile-icon-size:--spacing(3)]", last && step <= s.current && "bg-success text-white"),
			"aria-hidden": "true"
		}, stop.icon()))), !last && Leg({
			rest: stop.rest,
			live: active
		}));
	})))), StepperPanel({
		class: "mt-5 text-center"
	}, stops.map((stop, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-muted-foreground flex items-center justify-center gap-1.5 text-xs whitespace-nowrap"
	}, stop.place, el("span", {
		"aria-hidden": "true",
		class: "bg-muted-foreground/40 size-1 shrink-0 rounded-full"
	}), "km ", stop.km), el("p", {
		class: "text-sm font-medium"
	}, stop.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, stop.note))), StepperContent({
		value: stops.length + 1
	}, el("p", {
		class: "text-muted-foreground text-xs"
	}, "All ", stops.length, " stops done"), el("p", {
		class: "text-sm font-medium"
	}, "Trip complete"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "The load is signed for and the trip is closed.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton)));
}
