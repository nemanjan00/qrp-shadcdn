// Ported from ReUI's c-stepper-23 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Frame, FramePanel } from "@nemanjan00/qrp-shadcdn/reui/frame";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
// Each step owns a color. Its column sets it as the text color, and the bar
// and indicator inherit it through currentColor. The theme has no blue token,
// so step 3 takes the palette color.
const steps = [{
	color: "text-info",
	caption: "Enter the card number and expiry"
}, {
	color: "text-warning",
	caption: "Add the billing address"
}, {
	color: "text-blue-500",
	caption: "Confirm the card with your bank"
}, {
	color: "text-success",
	caption: "Review and save the card"
}];

// The design's 3:1 dashed ring on a 12px box, its 1.4 stroke overflowing the
// box. pathLength 36 closes the dashes in nine even segments, turned to start
// at 1 o'clock. Loading dims the track under a 38.5% arc that rests at 11 to
// 4 o'clock when motion is reduced.
function Ring({
	spin = false
} = {}) {
	return el("svg", {
		viewBox: "0 0 12 12",
		fill: "none",
		stroke: "currentColor",
		"stroke-width": "1.4",
		"aria-hidden": "true",
		class: "size-3 overflow-visible"
	}, el("circle", {
		cx: "6",
		cy: "6",
		r: "6",
		"stroke-dasharray": "3 1",
		pathLength: 36,
		transform: "rotate(-54 6 6)",
		"stroke-opacity": spin ? 0.4 : 1
	}), spin && el("circle", {
		cx: "6",
		cy: "6",
		r: "6",
		"stroke-dasharray": "38.5 61.5",
		"stroke-dashoffset": 32.7,
		pathLength: 100,
		class: "origin-center motion-safe:animate-spin"
	}));
}

// Off the active step the indicator sits at 40% opacity, which dims these
// too. Completed and loading are spelled out for screen readers as well.
const indicators = {
	completed: [el("svg", {
		viewBox: "0 0 14 14",
		fill: "none",
		stroke: "currentColor",
		"stroke-linecap": "round",
		"stroke-linejoin": "round",
		"aria-hidden": "true",
		class: "size-3.5"
	}, el("circle", {
		cx: "7",
		cy: "7",
		r: "6.3",
		"stroke-width": "1.4"
	}), el("path", {
		d: "m4.33 7.15 1.67 1.54 3.67-3.38",
		"stroke-width": "1.5"
	})), el("span", {
		class: "sr-only"
	}, "Completed")],
	inactive: Ring(),
	loading: [Ring({
		spin: true
	}), el("span", {
		class: "sr-only"
	}, "In progress")]
};
function CardIllustration() {
	return el("svg", {
		width: "200",
		height: "130",
		viewBox: "0 0 200 130",
		fill: "none",
		"aria-hidden": "true"
	}, el("rect", {
		x: "48",
		y: "12",
		width: "120",
		height: "78",
		rx: "10",
		transform: "rotate(6 108 51)",
		class: "fill-muted/50 dark:fill-muted/25"
	}), el("rect", {
		x: "36",
		y: "18",
		width: "128",
		height: "82",
		rx: "10",
		"stroke-width": "1.5",
		class: "fill-background stroke-border"
	}), el("rect", {
		x: "52",
		y: "38",
		width: "22",
		height: "16",
		rx: "3",
		class: "fill-muted-foreground/15 stroke-muted-foreground/20"
	}), el("path", {
		d: "M52 46H74M63 38V54",
		"stroke-width": "0.8",
		class: "stroke-muted-foreground/15"
	}), el("path", {
		d: "M84 42Q87 46 84 50M88 40Q92 46 88 52M92 38Q97 46 92 54",
		"stroke-width": "1.5",
		"stroke-linecap": "round",
		class: "stroke-muted-foreground/20"
	}), [56, 64, 72, 80, 94, 102, 110, 118].map(cx => el("circle", {
		cx: cx,
		cy: "68",
		r: "2",
		class: cx < 90 ? "fill-muted-foreground/20" : "fill-muted-foreground/15"
	})), el("rect", {
		x: "52",
		y: "80",
		width: "40",
		height: "3",
		rx: "1.5",
		class: "fill-muted-foreground/12"
	}), el("rect", {
		x: "120",
		y: "80",
		width: "28",
		height: "3",
		rx: "1.5",
		class: "fill-muted-foreground/12"
	}), el("circle", {
		cx: "140",
		cy: "88",
		r: "6",
		class: "fill-muted-foreground/8"
	}), el("circle", {
		cx: "150",
		cy: "88",
		r: "6",
		class: "fill-muted-foreground/12"
	}), el("circle", {
		cx: "26",
		cy: "50",
		r: "3",
		class: "fill-primary/10"
	}), el("circle", {
		cx: "180",
		cy: "40",
		r: "2",
		class: "fill-primary/10"
	}), el("path", {
		d: "M174 70L178 66V74Z",
		class: "fill-muted-foreground/10"
	}));
}
export default function Pattern() {
	const s = state({
		current: 2
	});
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > steps.length;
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
		class: "@container max-w-175",
		"aria-label": "Add a card"
	}, Frame({
		class: "w-full",
		variant: "ghost"
	}, FramePanel(StepperNav({
		class: "-mx-(--frame-panel-px) -mt-(--frame-panel-py) flex data-[orientation=horizontal]:w-auto"
	}, steps.map((item, index) => {
		const step = index + 1;

		// The primitive shows loading on the active step only, so every
		// step carries the flag and the spinner follows the selection.
		return StepperItem({
			step: step,
			loading: true,
			class: "min-w-0 flex-1"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === steps.length ? 0 : undefined),
			class: "w-full min-w-0 rounded-none focus-visible:ring-inset"
		}, el("span", {
			class: cn("flex h-7.5 min-w-0 flex-1 flex-col justify-between", item.color)
		}, el("span", {
			"aria-hidden": "true",
			class: "h-1 bg-current group-data-[state=active]/step:h-2 group-data-[state=active]/step:rounded-b-[min(var(--radius-sm)_-_2px,var(--frame-panel-radius))]"
		}), el("span", {
			class: "flex items-center justify-between gap-1 px-3 whitespace-nowrap"
		}, StepperTitle({
			class: "text-current/60 data-[state=active]:text-current"
		}, el("span", {
			class: "@max-md:sr-only"
		}, "Step "), step), StepperIndicator({
			class: "size-3 overflow-visible bg-transparent text-current opacity-40 data-[state=active]:bg-transparent data-[state=active]:text-current data-[state=active]:opacity-100 data-[state=completed]:size-3.5 data-[state=completed]:bg-transparent data-[state=completed]:text-current"
		})))));
	})), StepperPanel({
		class: "mt-6 flex flex-col items-center"
	}, CardIllustration(), steps.map((item, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-muted-foreground text-center text-sm"
	}, item.caption))), StepperContent({
		value: steps.length + 1
	}, el("p", {
		class: "text-muted-foreground text-center text-sm"
	}, "Card saved and ready to use"))), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton))));
}
