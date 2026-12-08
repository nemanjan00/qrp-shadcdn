/**
 * utils/theme-transition.js — the dark/light switch as a reveal: the new theme
 * grows as a circle from the toggle over the page (a View Transition).
 *
 * The motion lives in CSS (styles/theme.css: `qs-theme-reveal` on
 * ::view-transition-new(root), scoped to `html[data-qs-theme-transition]`, so
 * an app's other view transitions are untouched). Here we only measure the
 * circle's centre and radius and set them on <html> BEFORE the transition
 * starts, so the clip holds from the very first frame (no flash of the new
 * theme), then apply the change inside the transition and clean up after.
 *
 * Falls back to an instant switch when the browser has no
 * document.startViewTransition, under prefers-reduced-motion, or when the
 * resolved theme would not change.
 */

const ATTR = "data-qs-theme-transition";
const VARS = {
	x: "--qs-theme-x",
	y: "--qs-theme-y",
	radius: "--qs-theme-r",
	duration: "--qs-theme-duration",
	easing: "--qs-theme-easing"
};
const DURATION = 1000;
const EASING = "ease-in-out";
// How long to wait for a closing menu/popover so the old snapshot doesn't catch it mid-exit.
const SETTLE_MS = 400;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const CLOSING = "[data-state=\"closed\"]";

// Only the latest switch may clean up: an earlier one finishing (or being
// skipped by the next) must not strip the vars the next one is using.
let generation = 0;

const matches = (query) => typeof window.matchMedia === "function" && window.matchMedia(query).matches;

const resolveTheme = (theme) => {
	if(theme === "system") {
		return matches(DARK_QUERY) ? "dark" : "light";
	}

	return theme === "dark" ? "dark" : "light";
};

const currentTheme = (root) => (root.classList.contains("dark") ? "dark" : "light");

const canAnimate = () => typeof document.startViewTransition === "function" && !matches(REDUCED_MOTION);

const centreOf = (node) => {
	const rect = node.getBoundingClientRect();

	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
};

/**
 * Where the circle starts: an element's centre; an event's pointer position
 * (or its target's centre for a keyboard click, which has no pointer); {x, y};
 * by default the top-right corner.
 */
const originPoint = (origin) => {
	if(origin && typeof origin.getBoundingClientRect === "function") {
		return centreOf(origin);
	}

	if(origin && typeof origin.clientX === "number") {
		const keyboard = origin.detail === 0 && origin.target && typeof origin.target.getBoundingClientRect === "function";

		if(keyboard) {
			return centreOf(origin.target);
		}

		return { x: origin.clientX, y: origin.clientY };
	}

	if(origin && typeof origin.x === "number" && typeof origin.y === "number") {
		return { x: origin.x, y: origin.y };
	}

	return { x: window.innerWidth, y: 0 };
};

const isClosing = () => typeof document.getAnimations === "function" && document.getAnimations().some((animation) => {
	const target = animation.effect && animation.effect.target;

	return animation.playState === "running" && Boolean(target) && typeof target.closest === "function" && target.closest(CLOSING) !== null;
});

/** Resolve once no closing layer is animating, or after `limit` ms. */
const settle = (limit) => new Promise((resolve) => {
	if(!(limit > 0) || typeof requestAnimationFrame !== "function") {
		resolve();
		return;
	}

	const started = Date.now();
	const tick = () => {
		if(!isClosing() || Date.now() - started > limit) {
			resolve();
			return;
		}

		requestAnimationFrame(tick);
	};

	requestAnimationFrame(tick);
});

const prepare = (root, point, options) => {
	const radius = Math.hypot(
		Math.max(point.x, window.innerWidth - point.x),
		Math.max(point.y, window.innerHeight - point.y)
	);

	root.style.setProperty(VARS.x, `${point.x}px`);
	root.style.setProperty(VARS.y, `${point.y}px`);
	root.style.setProperty(VARS.radius, `${radius}px`);
	root.style.setProperty(VARS.duration, `${options.duration === undefined ? DURATION : options.duration}ms`);
	root.style.setProperty(VARS.easing, options.easing || EASING);
	root.setAttribute(ATTR, "");
};

const cleanup = (root) => {
	Object.keys(VARS).forEach((key) => root.style.removeProperty(VARS[key]));
	root.removeAttribute(ATTR);
};

/**
 * Switch the theme with a circular reveal growing from `options.origin`.
 *
 * `theme` is either the next theme — "light", "dark" or "system", applied by
 * toggling the `dark` class on <html> — or a function that applies the change
 * itself (flip your state, persist it, sync iframes). The function runs
 * synchronously inside the transition, so the new snapshot already shows the
 * new theme; it may return a promise, which the transition waits for.
 *
 * @param {"light"|"dark"|"system"|Function} theme the next theme, or a function applying it
 * @param {object} [options]
 * @param {Element|Event|{x: number, y: number}} [options.origin] where the circle
 *   starts (the toggle); default the top-right corner
 * @param {number} [options.duration] reveal length in ms (default 1000)
 * @param {string} [options.easing] CSS easing (default "ease-in-out")
 * @param {boolean} [options.changed] for a function `theme`: false when it
 *   leaves the resolved theme as it is, which skips the reveal (default true)
 * @param {number} [options.settle] max ms to wait for a closing menu or
 *   popover to finish its exit before the old snapshot is taken (default 400, 0 = don't wait)
 * @returns {Promise<void>} settles when the switch (and its reveal) is done
 */
export const switchTheme = (theme, options = {}) => {
	const root = document.documentElement;
	const custom = typeof theme === "function";
	let update = theme;
	let changed = options.changed !== false;

	if(!custom) {
		const next = resolveTheme(theme);

		update = () => {
			root.classList.toggle("dark", next === "dark");
		};
		changed = next !== currentTheme(root);
	}

	if(!changed || !canAnimate()) {
		return Promise.resolve(update());
	}

	// Measure now: the toggle may sit in a menu that is about to leave the DOM.
	const point = originPoint(options.origin);

	generation += 1;
	const mine = generation;

	return settle(options.settle === undefined ? SETTLE_MS : options.settle).then(() => {
		prepare(root, point, options);

		let transition;

		try {
			transition = document.startViewTransition(() => update());
		} catch(error) {
			cleanup(root);
			throw error;
		}

		const done = transition.finished.catch(() => undefined).then(() => {
			if(generation === mine) {
				cleanup(root);
			}
		});

		return Promise.all([transition.updateCallbackDone, done]).then(() => undefined);
	});
};
