// Ported from ReUI's c-stepper-16 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, when } from "@nemanjan00/qrp";
import { Button, Separator, Tooltip, TooltipContent, TooltipTrigger, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge, Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check, CircleDashed, Info } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const stops = [{
	address: "Damrak 12",
	time: "09:12"
}, {
	address: "Rokin 75",
	time: "09:31"
}, {
	address: "Nieuwezijds 112",
	time: "09:48"
}, {
	address: "Spuistraat 210",
	time: "10:05"
}, {
	address: "Haarlemmerstraat 44",
	time: "10:20"
}];

// The 14px ring stays transparent and the 10px dot inside it carries the
// state color, so the 1px gap between them shows whatever surface is behind.
const completed = el("span", {
	class: "bg-success flex size-2.5 items-center justify-center rounded-full text-white"
}, lucideIcon("check", Check, {
	class: "size-2",
	"aria-hidden": "true"
}));
function Pending() {
	return el("span", {
		class: "bg-ring/80 flex size-2.5 items-center justify-center rounded-full text-white"
	}, lucideIcon("circle-dashed", CircleDashed, {
		class: "size-2",
		"aria-hidden": "true"
	}));
}

// The current step trades its solid ring for a dashed track with a 2px green
// arc spinning over it, inset so the arc stays inside the box and 1px clear
// of the dot. pathLength={44} counts the ring as 44 units, so the track closes
// in eleven 3+1 dashes at any size; only the arc moves.
function Current() {
	return el("span", {
		class: "relative flex size-3.5 items-center justify-center"
	}, el("svg", {
		viewBox: "0 0 14 14",
		fill: "none",
		"stroke-width": "1",
		"aria-hidden": "true",
		class: "absolute inset-0 size-full"
	}, el("circle", {
		cx: "7",
		cy: "7",
		r: "6",
		pathLength: 44,
		"stroke-dasharray": "3 1",
		class: "stroke-ring/50"
	}), el("circle", {
		cx: "7",
		cy: "7",
		r: "6",
		pathLength: 44,
		"stroke-width": "2",
		"stroke-linecap": "round",
		"stroke-dasharray": "15 29",
		class: "stroke-success origin-center motion-safe:animate-spin"
	})), el("span", {
		class: "bg-ring/80 size-2 rounded-full"
	}));
}
const indicators = {
	completed,
	inactive: Pending(),
	loading: Current()
};
export default function Pattern() {
	const s = state({
		current: 3
	});
	const prevRef = { current: null };
	const nextRef = { current: null };
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > stops.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
		if (step === 1) nextRef.current?.focus();
		if (step > stops.length) prevRef.current?.focus();
	}
	return el("div", {
		class: "@container mx-auto w-full max-w-lg"
	}, Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		orientation: "vertical",
		indicators: indicators,
		class: "flex flex-col gap-6 @md:flex-row @md:items-start",
		"aria-label": "Delivery route"
	}, StepperNav({
		class: "w-full max-w-60 shrink-0 gap-2.5"
	}, stops.map((stop, index) => {
		const step = index + 1;
		const status = () => step < s.current ? `Arrived at ${stop.time}` : step === s.current ? "On time" : `Expected at ${stop.time}`;

		// The primitive shows loading on the active stop only, so every
		// stop carries the flag and the spinner stands in for an active
		// indicator. Each row is 20px (the badge's height) with or without
		// the badge, so the separators sit at one fixed offset.
		return StepperItem({
			step: step,
			loading: true,
			class: "relative min-h-5 justify-start gap-1.5 group-data-[orientation=vertical]/stepper-nav:flex-row"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === stops.length ? 0 : undefined),
			class: "relative gap-1.5 after:absolute after:inset-x-0 after:-inset-y-1.25"
		}, StepperIndicator({
			class: "border-ring/80 data-[state=completed]:border-success size-3.5 border bg-transparent data-[state=active]:border-0 data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		}), StepperTitle(stop.address), el("span", {
			class: "sr-only"
		}, ", ", status)), when(() => step === s.current, () => Badge({
			variant: "success-light",
			radius: "full",
			"aria-hidden": "true"
		}, status),
		// TODO(qrp): a when() branch that returns a DocumentFragment (Tooltip)
		// throws on switch ("f.remove is not a function"); hand it the nodes.
		// Base UI's TooltipTrigger renders its own <button> (with an id); ours
		// marks a child, which keeps its own data-slot.
		// No TooltipProvider in the source, so Base UI's 600ms default delay.
		() => [...Tooltip({ delayDuration: 600 }, TooltipTrigger(el("button", {
			type: "button",
			id: `stop-tooltip-${step}`,
			"data-slot": "tooltip-trigger",
			tabindex: -1,
			"aria-hidden": "true",
			class: "flex"
		}, lucideIcon("info", Info, {
			class: "text-muted-foreground hover:text-foreground size-3.5",
			"aria-hidden": "true"
		}))), TooltipContent(status)).childNodes]), step < stops.length && StepperSeparator({
			// tailwind-merge drops `to-ring/80` for a later `to-success`; utils/merge.js
			// doesn't know the gradient-stop color group, so the example leaves it out.
			// TODO(merge.js): resolve `to-*` gradient colors like tailwind-merge.
			class: () => cn("from-ring/80 data-[state=completed]:from-success pointer-events-none absolute start-1.75 top-4.5 m-0 -translate-x-1/2 bg-transparent bg-linear-to-b to-70% mask-[radial-gradient(circle_closest-side,#000_90%,transparent)] mask-size-[0.1875rem_0.3125rem] mask-center group-data-[orientation=vertical]/stepper-nav:h-3.5 group-data-[orientation=vertical]/stepper-nav:w-0.75 rtl:translate-x-1/2", step + 1 < s.current ? "to-success" : "to-ring/80 data-[state=completed]:to-ring")
		}));
	})), Separator({
		"aria-hidden": "true",
		class: "@md:hidden"
	}), Separator({
		"aria-hidden": "true",
		orientation: "vertical",
		class: "hidden @md:block"
	}), el("div", {
		class: "flex min-w-0 flex-1 flex-col gap-3 text-start"
	}, StepperPanel(stops.map((stop, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, stop.address), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Stop ", index + 1, " of ", stops.length, ", due at ", stop.time))), StepperContent({
		value: stops.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Route complete"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "All ", stops.length, " stops delivered"))), el("div", {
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
