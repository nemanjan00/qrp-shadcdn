/**
 * components/carousel.js — Carousel on native scroll-snap (shadcn uses Embla).
 *
 *   Carousel({ opts: { align: "start", loop: true }, setApi: (api) => … },
 *     CarouselContent(...slides.map((s) => CarouselItem({ class: "basis-1/3" }, s))),
 *     CarouselPrevious(), CarouselNext())
 *
 * Swipe / trackpad scrolling snaps natively; buttons and ←/→ move one slide.
 * `setApi(api)` hands back `{ scrollPrev, scrollNext, scrollTo(i), canScrollPrev(),
 * canScrollNext(), selectedScrollSnap(), scrollSnapList(), on, off, state }` where
 * `state` is reactive `{ index, count, canPrev, canNext }` and `on(event, fn)` /
 * `off(event, fn)` follow Embla's events ("select", "scroll", "reInit").
 * `plugins` are functions `(api) => cleanup?`, e.g. `carouselAutoplay({ delay })`.
 * https://ui.shadcn.com/docs/components/carousel
 */

import { el, state, effect, onDispose } from "@nemanjan00/qrp";
import { parseArgs, pick, cn, watchTree } from "../utils/index.js";
import { Button } from "./button.js";
import { ChevronLeftIcon, ChevronRightIcon } from "../icons/index.js";

/** The caller's class per part, so the root can compose orientation defaults
 *  without fighting a user override (shadcn relies on tailwind-merge here). */
const userClass = new WeakMap();

const ORIENTED = {
	horizontal: {
		track: "-ml-4",
		item: "pl-4",
		itemOverride: /(^|\s)p[lx]?-/,
		previous: "top-1/2 -left-12 -translate-y-1/2",
		next: "top-1/2 -right-12 -translate-y-1/2",
		viewport: "overflow-x-auto overscroll-x-contain snap-x snap-mandatory no-scrollbar",
		start: "left",
		size: "width",
		scroll: "scrollLeft",
		scrollSize: "scrollWidth",
		client: "clientWidth",
		padding: "paddingLeft",
		paddingEnd: "paddingRight",
		margin: "scrollMarginLeft"
	},
	vertical: {
		track: "-mt-4 flex-col",
		item: "pt-4",
		itemOverride: /(^|\s)p[ty]?-/,
		previous: "-top-12 left-1/2 -translate-x-1/2 rotate-90",
		next: "-bottom-12 left-1/2 -translate-x-1/2 rotate-90",
		viewport: "overflow-y-auto overscroll-y-contain snap-y snap-mandatory no-scrollbar",
		start: "top",
		size: "height",
		scroll: "scrollTop",
		scrollSize: "scrollHeight",
		client: "clientHeight",
		padding: "paddingTop",
		paddingEnd: "paddingBottom",
		margin: "scrollMarginTop"
	}
};

const SNAP = { start: "snap-start", center: "snap-center", end: "snap-end" };

const remember = (node, value) => {
	userClass.set(node, value);

	return node;
};

const userOf = (node) => userClass.get(node) || "";

const classText = (value) => (typeof value === "function" ? value() : value) || "";

export const CarouselContent = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);
	// The track has no slot of its own (shadcn's markup); qrp's role marker finds it.
	const track = remember(el("div", Object.assign({ "data-qs-role": "carousel-track", class: "flex" }, rest), ...children), own.class);

	return el("div", { "data-slot": "carousel-content", class: "overflow-hidden" }, track);
};

export const CarouselItem = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class"]);

	return remember(el("div", Object.assign({
		"data-slot": "carousel-item",
		role: "group",
		"aria-roledescription": "slide",
		// A caller's basis-* (basis-1/3 for three per view) replaces the default.
		class: cn("min-w-0 shrink-0 grow-0", /(^|\s)basis-/.test(classText(own.class)) ? null : "basis-full", own.class)
	}, rest), ...children), own.class);
};

const navButton = (slot, label, icon) => (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "variant", "size"]);

	return remember(Button(Object.assign({ "data-slot": slot }, rest, {
		variant: own.variant || "outline",
		// "icon-sm" as in current shadcn; `size-8` keeps the 32px round button.
		size: own.size || "icon-sm",
		class: cn("absolute size-8 rounded-full", own.class)
	}), ...(children.length ? children : [icon(), el("span", { class: "sr-only" }, label)])), own.class);
};

export const CarouselPrevious = navButton("carousel-previous", "Previous slide", ChevronLeftIcon);
export const CarouselNext = navButton("carousel-next", "Next slide", ChevronRightIcon);

/**
 * `Carousel(props, ...parts)`.
 *
 * @param {object} [props]
 * @param {("horizontal"|"vertical")} [props.orientation] default horizontal
 * @param {object} [props.opts] `{ align: "start"|"center"|"end", loop: boolean }`
 * @param {Function} [props.setApi] (api) => void — see the file header
 * @returns {HTMLElement}
 */
export const Carousel = (...args) => {
	const { props, children } = parseArgs(args);
	const [own, rest] = pick(props, ["class", "orientation", "opts", "setApi", "plugins"]);
	const opts = own.opts || {};
	const orientation = own.orientation || (opts.axis === "y" ? "vertical" : "horizontal");
	const axis = ORIENTED[orientation];
	// TODO(qrp-shadcdn): Embla (shadcn's engine) defaults to "center" with
	// trimmed snaps; "start" stays the default until snaps are de-duplicated.
	const align = opts.align || "start";
	const live = state({ index: 0, count: 0, canPrev: false, canNext: false });

	const root = el("div", Object.assign({
		"data-slot": "carousel",
		role: "region",
		"aria-roledescription": "carousel"
	}, rest, { class: cn("relative", own.class) }), ...children);

	const viewport = root.querySelector("[data-slot=carousel-content]");
	const track = root.querySelector("[data-qs-role=carousel-track]");
	const previous = root.querySelector("[data-slot=carousel-previous]");
	const next = root.querySelector("[data-slot=carousel-next]");

	if(!viewport || !track) {
		return root;
	}

	viewport.className = axis.viewport;
	// cn lets a caller's margin (-mt-1) replace the default gutter while the
	// vertical axis keeps flex-col.
	track.className = cn("flex", axis.track, classText(userOf(track)));

	if(previous) {
		previous.classList.add(...axis.previous.split(" "));
	}

	if(next) {
		next.classList.add(...axis.next.split(" "));
	}

	// Embla-style events: "select" when the selected snap changes, "scroll",
	// and "reInit" when the slide count changes.
	const listeners = { select: new Set(), scroll: new Set(), reInit: new Set() };
	const api = {};
	const emit = (event) => [...(listeners[event] || [])].forEach((fn) => fn(api, event));
	const select = (index) => {
		if(live.index !== index) {
			live.index = index;
			emit("select");
		}
	};

	const items = () => [...track.children].filter((node) => node.getAttribute("data-slot") === "carousel-item");

	// Where the viewport must scroll to so item i's CONTENT box (inside its
	// gutter padding) sits at the aligned position.
	const snapOf = (item) => {
		const style = getComputedStyle(item);
		const pad = parseFloat(style[axis.padding]) || 0;
		const padEnd = parseFloat(style[axis.paddingEnd]) || 0;
		const offset = item.getBoundingClientRect()[axis.start] - viewport.getBoundingClientRect()[axis.start] + viewport[axis.scroll];
		const content = item.getBoundingClientRect()[axis.size] - pad - padEnd;
		const view = viewport[axis.client];
		const max = viewport[axis.scrollSize] - view;
		const alignShift = { start: 0, center: (view - content) / 2, end: view - content }[align];

		return Math.max(0, Math.min(max, offset + pad - alignShift));
	};

	const snaps = () => items().map(snapOf);

	// The snap a programmatic smooth scroll is heading to: it stays selected
	// while the viewport passes the snaps in between (Embla selects the target
	// at once), until the scroll arrives or the user takes over.
	let heading = null;

	const sync = () => {
		const list = items();
		const positions = snaps();
		const at = viewport[axis.scroll];
		const max = viewport[axis.scrollSize] - viewport[axis.client];
		const nearest = positions.reduce((best, position, i) => (Math.abs(position - at) < Math.abs(positions[best] - at) ? i : best), 0);

		if(heading !== null && (heading >= positions.length || Math.abs(positions[heading] - at) < 1)) {
			heading = null;
		}

		const index = heading === null ? nearest : heading;

		// Snap to the content box, not the padded gutter, so native swipes land
		// exactly where the buttons do.
		list.forEach((item) => {
			item.classList.add(SNAP[align]);
			item.style[axis.margin] = `-${getComputedStyle(item)[axis.padding]}`;

			if(!axis.itemOverride.test(classText(userOf(item)))) {
				item.classList.add(axis.item);
			}
		});

		const recount = live.count !== list.length && live.count !== 0;

		live.count = list.length;
		select(list.length === 0 ? 0 : index);
		live.canPrev = Boolean(opts.loop) || at > 1;
		live.canNext = Boolean(opts.loop) || at < max - 1;

		if(recount) {
			emit("reInit");
		}
	};

	const scrollTo = (index, jump) => {
		const positions = snaps();

		if(positions.length === 0) {
			return;
		}

		const target = ((index % positions.length) + positions.length) % positions.length;

		heading = jump ? null : target;
		viewport.scrollTo({ [axis.start]: positions[target], behavior: jump ? "auto" : "smooth" });
		select(target);
	};

	const scrollPrev = () => {
		if(live.index === 0 && !opts.loop) {
			return;
		}

		scrollTo(live.index - 1);
	};

	const scrollNext = () => {
		const last = items().length - 1;

		if(live.index >= last && !opts.loop) {
			return;
		}

		scrollTo(live.index + 1);
	};

	if(previous) {
		previous.addEventListener("click", scrollPrev);
	}

	if(next) {
		next.addEventListener("click", scrollNext);
	}

	effect(() => {
		if(previous) {
			previous.disabled = !live.canPrev;
		}

		if(next) {
			next.disabled = !live.canNext;
		}
	});

	root.addEventListener("keydown", (event) => {
		if(event.target.closest("input, textarea, select, [contenteditable]")) {
			return;
		}

		if(event.key === "ArrowLeft") {
			event.preventDefault();
			scrollPrev();
		} else if(event.key === "ArrowRight") {
			event.preventDefault();
			scrollNext();
		}
	}, true);

	let frame = 0;
	const onScroll = () => {
		emit("scroll");
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(sync);
	};

	const onResize = () => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(sync);
	};

	const release = () => {
		heading = null;
	};

	viewport.addEventListener("scroll", onScroll, { passive: true });
	viewport.addEventListener("scrollend", release);
	viewport.addEventListener("wheel", release, { passive: true });
	viewport.addEventListener("pointerdown", release);
	viewport.addEventListener("touchstart", release, { passive: true });
	window.addEventListener("resize", onResize);

	const stopWatching = watchTree(track, sync);

	onDispose(() => {
		cancelAnimationFrame(frame);
		window.removeEventListener("resize", onResize);
		stopWatching();
	});

	// Measurements need layout: resync once the carousel is in the document.
	requestAnimationFrame(sync);

	Object.assign(api, {
		scrollPrev,
		scrollNext,
		scrollTo,
		canScrollPrev: () => live.canPrev,
		canScrollNext: () => live.canNext,
		selectedScrollSnap: () => live.index,
		scrollSnapList: snaps,
		on: (event, fn) => {
			if(listeners[event]) {
				listeners[event].add(fn);
			}

			return api;
		},
		off: (event, fn) => {
			if(listeners[event]) {
				listeners[event].delete(fn);
			}

			return api;
		},
		state: live,
		root
	});

	const cleanups = (own.plugins || []).filter((plugin) => typeof plugin === "function").map((plugin) => plugin(api));

	onDispose(() => cleanups.forEach((cleanup) => typeof cleanup === "function" && cleanup()));

	if(own.setApi) {
		own.setApi(api);
	}

	return root;
};

/**
 * Carousel plugin that advances one slide every `delay` ms (Embla's Autoplay).
 *
 *   Carousel({ plugins: [carouselAutoplay({ delay: 2000 })] }, …)
 *
 * @param {object} [options]
 * @param {number} [options.delay] ms per slide (default 4000)
 * @param {boolean} [options.stopOnInteraction] stop for good once the user presses the carousel (default true)
 * @param {boolean} [options.stopOnMouseEnter] pause while hovered (default false)
 * @param {boolean} [options.stopOnLastSnap] stop at the last slide instead of wrapping (default false)
 * @returns {Function} plugin `(api) => cleanup`
 */
export const carouselAutoplay = (options = {}) => (api) => {
	const delay = options.delay === undefined ? 4000 : options.delay;
	const stopOnInteraction = options.stopOnInteraction !== false;
	let timer = 0;
	let stopped = false;

	const stop = () => {
		clearTimeout(timer);
		timer = 0;
	};

	const play = () => {
		stop();

		if(stopped) {
			return;
		}

		timer = setTimeout(() => {
			if(api.canScrollNext()) {
				api.scrollNext();
			} else if(options.stopOnLastSnap) {
				stopped = true;

				return;
			} else {
				api.scrollTo(0);
			}

			play();
		}, delay);
	};

	const onPress = () => {
		if(stopOnInteraction) {
			stopped = true;
			stop();
		}
	};
	const onEnter = () => options.stopOnMouseEnter && stop();
	const onLeave = () => options.stopOnMouseEnter && play();

	api.root.addEventListener("pointerdown", onPress);
	api.root.addEventListener("mouseenter", onEnter);
	api.root.addEventListener("mouseleave", onLeave);
	api.on("select", play);
	play();

	return () => {
		stop();
		api.off("select", play);
		api.root.removeEventListener("pointerdown", onPress);
		api.root.removeEventListener("mouseenter", onEnter);
		api.root.removeEventListener("mouseleave", onLeave);
	};
};
