// Ported from ReUI's c-stepper-18 (https://reui.io, MIT, Copyright (c) 2025 Keenthemes Inc).
import { el, state, effect, onDispose } from "@nemanjan00/qrp";
import { Avatar, AvatarFallback, AvatarImage, Button, Carousel, CarouselContent, CarouselItem, cn } from "@nemanjan00/qrp-shadcdn";
import { Badge, Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from "@nemanjan00/qrp-shadcdn/reui";
import { Check, CircleDashed } from "lucide";
import { lucideIcon } from "../lib/lucide.js";
const stages = [{
	title: "Loaded",
	time: "15:08",
	summary: "Parcels scanned and loaded at depot B23.",
	details: [{
		label: "Depot",
		value: "B23"
	}, {
		label: "Agent",
		value: "Mark",
		avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=96&h=96&dpr=2&q=80"
	}]
}, {
	title: "Out",
	time: "15:10",
	summary: "Left the yard through gate A3 on schedule.",
	details: [{
		label: "Gate",
		value: "A3"
	}, {
		label: "Status",
		value: "On time",
		badge: "success-light"
	}]
}, {
	title: "Transit",
	time: "15:18",
	summary: "On the ring road at 18 km/h, 6 minutes behind plan.",
	details: [{
		label: "Speed",
		value: "18 km/h"
	}, {
		label: "Delay",
		value: "+6 min",
		badge: "warning-light"
	}]
}, {
	title: "Delivery",
	time: "15:28",
	summary: "Last of 8 stops, arriving in about 5 minutes.",
	details: [{
		label: "Stop",
		value: "8/8"
	}, {
		label: "ETA",
		value: "5 min",
		badge: "success-light"
	}]
}, {
	title: "Return",
	time: "15:45",
	summary: "Back to depot B23 to charge, battery at 62%.",
	details: [{
		label: "Depot",
		value: "B23"
	}, {
		label: "Battery",
		value: "62%"
	}]
}];
function Pending({
	spin = false
} = {}) {
	return el("span", {
		class: "bg-ring/80 flex size-5.5 items-center justify-center rounded-full text-white"
	}, lucideIcon("circle-dashed", CircleDashed, {
		class: cn("size-3.5", spin && "animate-spin"),
		"aria-hidden": "true"
	}));
}

// The 26px ring stays transparent and the 22px dot inside it carries the
// state color, so the 1px gap between them shows whatever surface is behind.
const indicators = {
	completed: el("span", {
		class: "bg-success flex size-5.5 items-center justify-center rounded-full text-white"
	}, lucideIcon("check", Check, {
		class: "size-3.5",
		"aria-hidden": "true"
	})),
	inactive: Pending(),
	loading: Pending({
		spin: true
	})
};

// A flex item with no text has its baseline at its bottom edge, so in an
// items-baseline row this dashed rule lands on the text baseline.
function Leader() {
	return el("span", {
		"aria-hidden": "true",
		class: "border-ring/30 min-w-2 flex-1 border-b border-dashed"
	});
}

// 4px dots spaced edge to edge by mask-repeat: space, so a connector at least
// one tile wide never shows a clipped dot. Tiles are in rem, like the box.
const dots = "m-0 bg-transparent bg-linear-to-r mask-[radial-gradient(circle_closest-side,#000_90%,transparent)] mask-size-[0.4375rem_0.25rem] mask-repeat-space rtl:bg-linear-to-l group-data-[orientation=horizontal]/stepper-nav:h-1";
const START_STEP = 4;
// Matches the fade width: a mouse resting this close to a faded edge
// steps the row that way, one stage per beat.
const EDGE_PX = 40;
const STEP_MS = 600;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Embla moves its row with transforms, so the source undoes the browser's
// native focus scroll and scrolls through Embla instead (watchFocus). Our
// Carousel is a native scroll container: the browser's focus scroll already
// brings a focused stage in, so no watchFocus is needed.
const carouselOptions = {
	align: "start",
	startIndex: START_STEP - 1
};

// The slides fully inside the viewport (Embla's slidesInView with
// inViewThreshold: 1).
const slidesInView = (api) => {
	const viewport = api.root.querySelector("[data-slot=carousel-content]");
	const box = viewport.getBoundingClientRect();
	const slides = [...api.root.querySelectorAll("[data-slot=carousel-item]")];

	return slides.map((slide, index) => [slide.getBoundingClientRect(), index])
		.filter(([rect]) => rect.left >= box.left - 1 && rect.right <= box.right + 1)
		.map(([, index]) => index);
};

export default function Pattern() {
	const s = state({
		current: START_STEP,
		api: undefined,
		edges: {
			prev: false,
			next: false
		}
	});
	const prevRef = { current: null };
	const nextRef = { current: null };
	// One past the last step marks every step complete. No tab is selected
	// then, so the last one keeps the tablist's tab stop.
	const allDone = () => s.current > stages.length;
	const hover = {
		current: {
			dir: 0,
			timer: 0
		}
	};

	// Each faded edge shows only while there is more row past it, so a
	// row that fits renders as a plain stepper: no fade, nothing to drag.
	effect(() => {
		if (!s.api) return;
		const next = {
			prev: s.api.state.canPrev,
			next: s.api.state.canNext
		};
		if (s.edges.prev !== next.prev || s.edges.next !== next.next) s.edges = next;
	});

	// Previous and Next live outside the row, so bring the active stage in
	// when it is not fully visible. Snaps are trimmed at the end, so a late
	// stage shares the last snap.
	effect(() => {
		const current = s.current;
		if (!s.api || slidesInView(s.api).includes(current - 1)) return;
		const snap = Math.min(current - 1, s.api.scrollSnapList().length - 1);
		s.api.scrollTo(snap, reducedMotion());
	});
	onDispose(() => window.clearInterval(hover.current.timer));
	function hoverEdge(dir) {
		if (!s.api || dir === hover.current.dir) return;
		window.clearInterval(hover.current.timer);
		hover.current = {
			dir,
			timer: 0
		};
		if (!dir) return;
		const step = () => {
			if (dir < 0 ? !s.api.canScrollPrev() : !s.api.canScrollNext()) {
				return hoverEdge(0);
			}
			if (dir < 0) s.api.scrollPrev(reducedMotion());else s.api.scrollNext(reducedMotion());
		};
		step();
		hover.current.timer = window.setInterval(step, STEP_MS);
	}
	function onPointerMove(event) {
		if (event.pointerType !== "mouse" || event.buttons) return hoverEdge(0);
		const {
			left,
			right
		} = event.currentTarget.getBoundingClientRect();
		hoverEdge(event.clientX < left + EDGE_PX && s.edges.prev ? -1 : event.clientX > right - EDGE_PX && s.edges.next ? 1 : 0);
	}
	function goTo(step) {
		s.current = step;
		// The pressed button disables itself at either end, so focus moves
		// to its partner.
		if (step === 1) nextRef.current?.focus();
		if (step > stages.length) prevRef.current?.focus();
	}
	const carousel = Carousel({
		// Our Carousel has no startIndex: jump to it once laid out.
		setApi: value => {
			requestAnimationFrame(() => {
				value.scrollTo(Math.min(carouselOptions.startIndex, value.scrollSnapList().length - 1), true);
				s.api = value;
			});
		},
		opts: carouselOptions,
		role: undefined,
		"aria-roledescription": undefined,
		// TODO(carousel): the source switches Embla's arrow-key handler off
		// (onKeyDownCapture={undefined}); ours can't be, so ←/→ also step the
		// row (a no-op while the row fits).
		onpointermove: onPointerMove,
		onpointerleave: () => hoverEdge(0),
		"data-prev": () => s.edges.prev || undefined,
		"data-next": () => s.edges.next || undefined,
		class: "-m-1 min-w-0 flex-1 data-next:mask-r-from-[calc(100%-2.5rem)] data-prev:mask-l-from-[calc(100%-2.5rem)]"
	}, CarouselContent({
		class: "ml-0 py-1"
	}, stages.map((stage, index) => {
		const step = index + 1;
		const last = step === stages.length;

		// The primitive shows loading on the active stage only, so every
		// stage carries the flag, the spinner follows the selection and
		// `indicators` needs no `active` entry.
		return CarouselItem({
			role: undefined,
			"aria-roledescription": undefined,
			class: cn("basis-auto pl-1", last ? "min-w-32 pr-1" : "grow")
		}, StepperItem({
			step: step,
			loading: true,
			class: "items-stretch justify-start gap-2 group-data-[orientation=horizontal]/stepper-nav:flex-col"
		}, el("div", {
			class: "flex items-center gap-1"
		}, StepperTrigger({
			tabIndex: () => (allDone() && step === stages.length ? 0 : undefined),
			"aria-label": stage.title
		}, StepperIndicator({
			class: "border-ring/80 data-[state=completed]:border-success size-6.5 border bg-transparent data-[state=active]:bg-transparent data-[state=completed]:bg-transparent"
		})), step < stages.length ? StepperSeparator({
			// tailwind-merge drops `to-ring/80` for a later `to-success`; utils/merge.js
			// doesn't know the gradient-stop color group, so the example leaves it out.
			// TODO(merge.js): resolve `to-*` gradient colors like tailwind-merge.
			class: () => cn(dots, "from-ring/80 data-[state=completed]:from-success to-70%", step + 1 < s.current ? "to-success" : "to-ring/80 data-[state=completed]:to-ring")
		}) : StepperSeparator({
			class: cn(dots, "from-ring/80 to-transparent")
		})), el("div", {
			class: cn("grid grid-cols-[auto_1fr] items-baseline gap-x-1 gap-y-1.5 ps-0.5", last ? "pe-1" : "pe-5")
		}, StepperTitle(stage.title), el("div", {
			class: "flex items-baseline gap-1"
		}, Leader(), el("span", {
			class: "text-muted-foreground text-xs whitespace-nowrap"
		}, stage.time)), el("dl", {
			class: "col-span-2 grid grid-cols-subgrid gap-y-1.5"
		}, stage.details.map(detail => el("div", {
			class: "col-span-2 grid grid-cols-subgrid items-baseline"
		}, el("dt", {
			class: "text-xs font-medium"
		}, detail.label), el("dd", {
			class: "flex items-baseline gap-1"
		}, Leader(), detail.avatar ? // Only the name takes part in baseline alignment (the avatar
		// centers itself), so the badge's baseline is its text and the
		// row lines up with its neighbours.
			Badge({
				variant: "outline",
				radius: "full",
				class: "items-baseline"
			}, Avatar({
				class: "size-3.5 self-center"
			}, AvatarImage({
				src: detail.avatar,
				alt: ""
			}), AvatarFallback(detail.value.charAt(0))), detail.value) : detail.badge ? Badge({
				variant: detail.badge,
				radius: "full"
			}, detail.value) : el("span", {
				class: "text-muted-foreground text-xs whitespace-nowrap"
			}, detail.value))))))));
	})));

	// The source drops the carousel's region/slide roles (role={undefined});
	// ours can't take an undefined override, so they come off here, with the
	// parts the Embla markup doesn't have (data-orientation, the track's slot).
	// TODO(carousel): let role/aria-roledescription be overridden.
	carousel.removeAttribute("role");
	carousel.removeAttribute("aria-roledescription");
	carousel.removeAttribute("data-orientation");
	carousel.querySelector("[data-slot=carousel-track]").removeAttribute("data-slot");
	carousel.querySelectorAll("[data-slot=carousel-item]").forEach((item) => {
		item.removeAttribute("role");
		item.removeAttribute("aria-roledescription");
	});

	return Stepper({
		value: () => s.current,
		onValueChange: value => {
			s.current = value;
		},
		indicators: indicators,
		class: "flex max-w-3xl flex-col gap-6",
		"aria-label": "Shipment timeline"
	}, StepperNav(carousel), StepperPanel({
		class: "text-center"
	}, stages.map((stage, index) => StepperContent({
		value: index + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, stage.title), el("p", {
		class: "text-muted-foreground text-sm"
	}, stage.summary))), StepperContent({
		value: stages.length + 1
	}, el("p", {
		class: "text-sm font-medium"
	}, "Run complete"), el("p", {
		class: "text-muted-foreground text-sm"
	}, "Back at depot B23 with every stop delivered.")), el("div", {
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
