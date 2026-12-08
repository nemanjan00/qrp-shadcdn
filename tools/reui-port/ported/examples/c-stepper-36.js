// Ported from ReUI's c-stepper-36 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge } from "@nemanjan00/qrp-shadcdn/reui/badge";
import { IconTile } from "@nemanjan00/qrp-shadcdn/reui/icon-tile";
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui/stepper";
import { Anchor, ArrowRight } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const stops = [{
	code: "SGSIN",
	port: "Singapore",
	carrier: "Maersk Sealand",
	voyage: "214E",
	terminal: "Tuas",
	summary: "Loaded at Tuas onto Maersk Sealand, voyage 214E, and sailed on 17 May.",
	details: [{
		label: "Loaded",
		value: "16 May"
	}, {
		label: "Departed",
		value: "17 May"
	}, {
		label: "Captain",
		value: "M. Walberg",
		badge: "outline",
		avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80"
	}, {
		label: "B/L",
		value: "MSK8842A"
	}]
}, {
	code: "LKCMB",
	port: "Colombo",
	carrier: "MSC Aurora",
	voyage: "088W",
	terminal: "SAGT",
	summary: "All 4 containers moved to MSC Aurora at SAGT and sailed on 22 May.",
	details: [{
		label: "Arrived",
		value: "21 May"
	}, {
		label: "Departed",
		value: "22 May"
	}, {
		label: "Containers",
		value: "4×40HC",
		warning: true
	}, {
		label: "Transship",
		value: "Done",
		badge: "success-light"
	}]
}, {
	code: "EGPSD",
	port: "Port Said",
	carrier: "MSC Aurora",
	voyage: "088W",
	terminal: "Med Sea",
	summary: "Through the Suez Canal on 26 May at 18 knots, now a day behind.",
	details: [{
		label: "Passed",
		value: "26 May"
	}, {
		label: "Speed",
		value: "18kn"
	}, {
		label: "Delay",
		value: "+1 day",
		badge: "warning-light"
	}],
	progress: 4
}, {
	code: "NLRTM",
	port: "Rotterdam",
	carrier: "MSC Aurora",
	voyage: "088W",
	terminal: "ECT Delta",
	summary: "Due at ECT Delta on 3 June to unload 1 container once customs clear it.",
	details: [{
		label: "ETA",
		value: "03 Jun"
	}, {
		label: "ETD",
		value: "04 Jun"
	}, {
		label: "Unload",
		value: "1×40HC",
		warning: true
	}, {
		label: "Customs",
		value: "Pending",
		badge: "secondary"
	}]
}, {
	code: "DEHAM",
	port: "Hamburg",
	carrier: "DB Cargo",
	voyage: "4410",
	terminal: "CTA",
	summary: "Due on 6 June, then the last 3 containers go on by DB Cargo train 4410.",
	details: [{
		label: "ETA",
		value: "06 Jun"
	}, {
		label: "ETD",
		value: "07 Jun"
	}, {
		label: "Unload",
		value: "3×40HC",
		warning: true
	}, {
		label: "Onward",
		value: "Rail",
		badge: "secondary"
	}]
}];
const segments = 6;

// The 34px ring stays transparent and the 28px dot inside it carries the
// state color, so the 2px gap between them shows whatever surface is behind.
// The theme has no blue token, so the route takes the palette blue-500.
function AnchorDot(props) {
	return el("span", {
		class: cn("flex size-7 items-center justify-center rounded-full", props.class)
	}, lucideIcon("anchor", Anchor, {
		class: "size-3.5",
		"aria-hidden": "true"
	}));
}
const reached = AnchorDot({
	class: "bg-blue-500 text-white"
});
const indicators = {
	completed: reached,
	active: reached,
	inactive: AnchorDot({
		class: "bg-input text-foreground"
	})
};

// The leg at sea is a 13px sine period repeated as a mask over a hard-stop
// gradient: blue for the distance sailed, ring for what is left. The style
// radius would clip the wave where it meets the ends, so it is squared off.
const wave = "bg-transparent bg-linear-to-r from-blue-500 from-75% to-ring/40 to-75% mask-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220,0,13,8%22%3E%3Cpath%20d=%22M0,4Q3.25,-2.5,6.5,4T13,4%22%20fill=%22none%22%20stroke=%22%23000%22%20stroke-width=%221.5%22/%3E%3C/svg%3E')] mask-size-[0.8125rem_0.5rem] mask-repeat-x rounded-none! rtl:bg-linear-to-l rtl:mask-right group-data-[orientation=horizontal]/stepper-nav:h-2";
function Row(props, ...children) {
	return el("div", {
		class: cn("flex items-center gap-1", props.class)
	}, el("dt", {
		class: "text-muted-foreground shrink-0"
	}, props.label), el("dd", {
		class: "flex min-w-0 flex-1 items-center justify-end gap-1 self-stretch"
	}, ...children));
}

// Skewed from its top end corner, so the slanted bar finishes flush with the
// values above it and leans forward in either direction.
function LegProgress({
	value,
	to
}) {
	return el("span", {
		role: "progressbar",
		"aria-label": `Progress to ${to}`,
		"aria-valuemin": 0,
		"aria-valuemax": segments,
		"aria-valuenow": value,
		class: "flex origin-top-right -skew-x-20 gap-0.5 rtl:origin-top-left rtl:skew-x-20"
	}, Array.from({
		length: segments
	}, (_, index) => el("span", {
		class: cn("h-2 w-2.5 rounded-xs border", index < value ? "border-success/60 bg-success/50" : "border-ring/60 bg-ring/20")
	})));
}
export default function Pattern() {
	const s = state({
		current: 3
	});
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > stops.length;
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves to
		// its partner.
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
		indicators: indicators,
		class: "@container flex w-full max-w-250 flex-col gap-6",
		"aria-label": "Shipment route"
	}, StepperNav(stops.map((stop, index) => {
		const step = index + 1;
		const next = stops[index + 1];
		return StepperItem({
			step: step,
			class: "min-w-0 items-stretch justify-start group-data-[orientation=horizontal]/stepper-nav:flex-col"
		}, el("div", {
			class: "-mb-2.5 hidden flex-col items-center gap-1 ps-8.5 whitespace-nowrap @3xl:flex"
		}, el("p", {
			class: "text-sm font-medium"
		}, stop.carrier), el("p", {
			class: "flex items-center gap-1 text-xs font-medium text-blue-500"
		}, stop.voyage, el("span", {
			"aria-hidden": "true",
			class: "before:bg-ring/40 flex w-2.5 justify-center before:h-3 before:w-px before:rotate-45"
		}), stop.terminal)), el("div", {
			class: "flex h-8.5 items-center"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === stops.length ? 0 : undefined),
			"aria-label": stop.port
		}, StepperIndicator({
			class: "border-input/50 size-8.5 border bg-transparent not-data-[state=inactive]:border-blue-500 data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		})), StepperSeparator({
			class: () => cn("bg-ring/20 m-0 data-[state=completed]:bg-blue-500", step === s.current && wave)
		})), el("div", {
			class: "mt-2.5 flex flex-col gap-2 ps-0.5 pe-4"
		}, StepperTitle({
			class: () => cn("whitespace-nowrap", !(allDone() && step === stops.length) && "@max-sm:not-data-[state=active]:sr-only")
		}, stop.code), el("dl", {
			class: "hidden flex-col gap-1 text-xs whitespace-nowrap @2xl:flex"
		}, stop.details.map((detail, row) => Row({
			label: detail.label,
			class: row > 1 ? "hidden @3xl:flex" : undefined
		}, el("span", {
			"aria-hidden": "true",
			class: "bg-ring/30 mb-1 h-px min-w-1 flex-1 self-end mask-[linear-gradient(to_right,transparent_25%,#000_0_75%,transparent_0)] mask-size-[0.25rem_100%] mask-repeat-space"
		}), detail.badge ? Badge({
			variant: detail.badge,
			radius: "full"
		}, detail.avatar && Avatar({
			class: "hidden size-3 @4xl:flex"
		}, AvatarImage({
			src: detail.avatar,
			alt: ""
		}), AvatarFallback(detail.value.charAt(0))), detail.value) : // Upcoming stops dim their figures, which stay
		// estimates until the vessel gets there. Counts take
		// yellow-600 to stay legible on white.
			el("span", {
				class: cn("truncate font-medium", detail.warning ? "group-data-[state=inactive]/step:text-warning/60 text-yellow-600" : "group-data-[state=inactive]/step:text-muted-foreground")
			}, detail.value))), next && stop.progress !== undefined && Row({
			class: "hidden @3xl:flex",
			label: ["To", " ", el("span", {
				class: "text-foreground font-medium"
			}, next.code)]
		}, LegProgress({
			value: stop.progress,
			to: next.port
		})))));
	}), IconTile({
		radius: "full",
		size: "sm",
		"aria-hidden": "true",
		class: "[--icon-tile-size:--spacing(8.5)] @3xl:mt-7.5"
	}, lucideIcon("arrow-right", ArrowRight, {
		class: "text-muted-foreground size-3.5 rtl:rotate-180"
	}))), StepperPanel({
		class: "text-center"
	}, stops.map((stop, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, stop.port), el("p", {
		class: "text-muted-foreground text-sm"
	}, stop.summary))), StepperContent({
		value: stops.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Arrived in Hamburg"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Discharged at the terminal, the voyage is complete.")), el("div", {
		class: "mt-3 flex justify-center gap-2"
	}, prevButton, nextButton)));
}
