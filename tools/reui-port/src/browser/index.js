import { chromium } from "playwright";
import { snapshotDom, DEFAULT_OPTIONS } from "../normalize/index.js";

// Fixed clock and viewport so dates, "now" markers and layout match on both sides.
const FIXED_TIME = new Date("2026-01-15T10:00:00Z");
const VIEWPORT = { width: 1280, height: 900 };
const READY_TIMEOUT = 15000;
// A modal's backdrop is stock styling that covers the whole page: base-vega's
// is bg-black/10 + backdrop-blur, new-york's bg-black/50, so every pixel
// behind an open Dialog differed (c-event-calendar-3: 84%). Its presence is
// still compared in the DOM; for the screenshot it is made see-through on
// both sides so what the example renders behind it is compared instead.
const SCREENSHOT_STYLE = "[data-slot=dialog-overlay], [data-slot=alert-dialog-overlay], [data-slot=sheet-overlay] { background: transparent !important; backdrop-filter: none !important; }";

/**
 * A scenario step. Selectors should use data-slot / role / text so the same
 * step works on the React and the qrp side.
 * @typedef {object} Step
 * @property {"click"|"hover"|"press"|"type"|"focus"|"drag"|"upload"|"wait"} do
 * @property {string} [selector]
 * @property {string} [key]  for "press"
 * @property {string} [text]  for "type"
 * @property {string} [to]  target selector for "drag"
 * @property {number} [steps]  for "drag": intermediate mouse moves. dnd-kit's
 *   sensors only activate on a move (past a 10px distance) and only track the
 *   moves after that, so a one-move drag drops the item on itself.
 * @property {boolean} [capture]  false: no snapshot after this step. For a step
 *   whose result sits behind a timer (a debounced search input, ReUI's
 *   c-data-grid-34): which side of the timer the snapshot lands on is a timing
 *   artifact, so the step is followed by a "wait" that is captured instead.
 */

const perform = (page, step) => {
	const target = step.selector ? page.locator(step.selector).first() : null;
	switch (step.do) {
		case "click": return target.click();
		case "hover": return target.hover();
		case "focus": return target.focus();
		case "type": return target.pressSequentially(step.text);
		case "press": return target ? target.press(step.key) : page.keyboard.press(step.key);
		case "drag": return target.dragTo(page.locator(step.to).first(), step.steps ? { steps: step.steps } : {});
		// Waits (bounded) for `selector` to show up: async results behind a
		// simulated fetch (ReUI's c-autocomplete-9), which settle() can't see.
		case "wait": return target.waitFor({ timeout: 10000 });
		// Picks files on an <input type=file> (no OS dialog): `files` is
		// [{ name, mimeType, size }], each a zero-filled buffer of `size` bytes.
		case "upload": return target.setInputFiles(step.files.map((file) => ({ name: file.name, mimeType: file.mimeType, buffer: Buffer.alloc(file.size || 0) })));
		default: return Promise.reject(new Error(`unknown step: ${step.do}`));
	}
};

// A streaming CodeBlock (ReUI's c-code-block-3/4 type text in on timers) is
// captured at whatever chunk the clock happens to reach, which differs run to
// run on either side: a timing artifact, not a port difference. On pages with
// a code block, wait (bounded) until no block is mid-stream and the example's
// text has stopped changing, so both sides snapshot the finished text.
const STREAM_TIMEOUT = 10000;
// Consecutive 50ms polls with unchanged text (the page clock is fixed, so
// time is counted in polls rather than read from Date/performance).
const STREAM_QUIET_POLLS = 6;
// The same artifact for a Trace with a running step (ReUI's c-trace-*): the
// example advances it on timers of up to ~3s (a progress counter, steps that
// finish one by one). While a `trace-line[data-status=running]` is on the
// page, wait until it is gone or the text has held still for 3.5s, so both
// sides snapshot the same step instead of whichever tick the clock reached.
const TRACE_QUIET_POLLS = 70;

const waitForStreams = (page) => {
	// Start every wait from a fresh watch: a debounced text that has not
	// changed YET would otherwise inherit the last step's quiet polls.
	return page.evaluate(() => {
		window.__streamWatch = null;
	}).then(() => page.waitForFunction(({ quiet, traceQuiet }) => {
		const running = document.querySelector("[data-slot=trace-line][data-status=running]");
		// A MessageScroller transcript streaming a reply (c-message-scroller-2)
		// marks its log aria-busy until the reply is done: same artifact.
		const busyLog = document.querySelector("[data-slot=message-scroller-content][aria-busy=true]");
		// A Cascader's live region (also inside Filters' field picker) commits
		// a query's result count 150ms after the last keystroke (ReUI's
		// ANNOUNCE_DEBOUNCE): captured before or after that depending on how
		// fast each side settles, a timing artifact (c-filters-2). Wait until
		// its text has held still for the quiet polls too (300ms > 150ms).
		const status = document.querySelector("[data-slot=cascader-status]");
		// An async Cascader level or row still fetching (ReUI's c-cascader-15
		// simulates a 700ms request) is captured loading or loaded depending
		// on how fast each side settles: a timing artifact. Wait (bounded)
		// until nothing in it is loading.
		if (document.querySelector("[data-slot=cascader-empty][data-state=loading], [data-slot=cascader-item][data-state=loading], [data-slot=cascader-item-chevron][data-state=loading], [data-slot=cascader-item-expander][data-state=loading]")) {
			window.__streamWatch = null;
			return false;
		}
		if (!document.querySelector("[data-slot=code-block]") && !running && !busyLog && !status) {
			return true;
		}
		const root = document.getElementById("example-root");
		const text = (root ? root.textContent : "") + (status ? `|${status.textContent}` : "");
		const last = window.__streamWatch;
		if (!last || last.text !== text) {
			window.__streamWatch = { text, polls: 0, since: performance.now() };
			return false;
		}
		last.polls += 1;
		// A trace's quiet period is measured in time, not polls: polls fire
		// faster than the 50ms asked for (70 took ~1.1s), shorter than a
		// c-trace-2 step that holds its text for 2.2s. performance.now() is not
		// frozen by setFixedTime (only Date is).
		const traceStill = performance.now() - last.since >= traceQuiet * 50;
		return !document.querySelector("[data-slot=code-block][data-streaming]") && !busyLog && (running ? traceStill : last.polls >= quiet);
	}, { quiet: STREAM_QUIET_POLLS, traceQuiet: TRACE_QUIET_POLLS }, { timeout: STREAM_TIMEOUT, polling: 50 }))
		.catch(() => null);
};

// Let transitions and portals settle: images finish loading (a remote avatar
// otherwise races the snapshot, and React and qrp reach "ready" at different
// times), then two frames plus any running animations.
const settle = (page) => {
	return waitForStreams(page).then(() => page.evaluate(() => new Promise((resolve) => {
		const loading = Array.from(document.images)
			.filter((image) => !image.complete)
			.map((image) => new Promise((done) => {
				image.addEventListener("load", done, { once: true });
				image.addEventListener("error", done, { once: true });
			}));
		const images = Promise.race([Promise.all(loading), new Promise((done) => setTimeout(done, 5000))]);
		images.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
			// Only animations that can end: an infinite one (a Spinner's
			// animate-spin) or a scroll-driven one (shadcn's scroll-fade-x mask,
			// on a scroll() timeline) never resolves `finished`, which hung the run.
			const ending = document.getAnimations().filter((animation) => {
				return animation.timeline === document.timeline && animation.effect && animation.effect.getComputedTiming().iterations !== Infinity;
			});
			// A smooth scroll in flight (a MessageScroller jump, ~200ms) is captured
			// at whatever offset each side's frame happened to reach: a timing
			// artifact. Wait (bounded, ~120 frames: the page clock is fixed, so
			// frames are counted) until no scroll offset moves for 3 frames.
			const offsets = () => Array.from(document.querySelectorAll("*"))
				.filter((node) => node.scrollTop || node.scrollLeft)
				.map((node) => `${node.scrollTop},${node.scrollLeft}`).join("|") + `|${window.scrollY}`;
			const quiet = (last, still, frames) => requestAnimationFrame(() => {
				const now = offsets();
				const calm = now === last ? still + 1 : 0;
				return calm >= 3 || frames > 120 ? resolve() : quiet(now, calm, frames + 1);
			});
			Promise.all(ending.map((animation) => animation.finished.catch(() => null))).then(() => quiet(offsets(), 0, 0));
		})));
	})));
};

const browser = {
	_instance: null,

	open: () => {
		return chromium.launch().then((instance) => {
			browser._instance = instance;
			return instance;
		});
	},

	close: () => {
		return browser._instance ? browser._instance.close() : Promise.resolve();
	},

	/**
	 * Renders one example on one side and snapshots it after every step.
	 * @returns {Promise<{name: string, errors: string[], states: Array<{step: Step|null, dom: object, screenshot: Buffer}>}>}
	 */
	run: (baseUrl, name, steps = []) => {
		const errors = [];
		const states = [];
		return browser._instance.newPage({ viewport: VIEWPORT, reducedMotion: "reduce" }).then((page) => {
			page.on("pageerror", (error) => errors.push(error.message));
			page.on("console", (message) => {
				if (message.type() === "error") {
					errors.push(message.text());
				}
			});
			// Images a step brings in (an autocomplete's avatar rows) load after
			// the initial networkidle. Base UI preloads them off-document, so the
			// DOM can't tell: wait (bounded) for in-flight image requests instead,
			// or each side snapshots at whatever point its network has reached.
			const pendingImages = new Set();
			const imageDone = (request) => pendingImages.delete(request);
			page.on("request", (request) => {
				if (request.resourceType() === "image") {
					pendingImages.add(request);
				}
			});
			page.on("requestfinished", imageDone);
			page.on("requestfailed", imageDone);
			const imagesIdle = () => {
				const started = Date.now();
				const poll = () => (pendingImages.size === 0 || Date.now() - started > 5000
					? page.waitForTimeout(50)
					: page.waitForTimeout(50).then(poll));
				return poll();
			};
			const capture = (step) => {
				// Settle first too: rows can arrive while settling (a spinner's
				// removal ends its animation) and only then request their images.
				return settle(page).then(imagesIdle).then(() => settle(page))
					.then(() => page.evaluate(snapshotDom, DEFAULT_OPTIONS))
					.then((dom) => page.screenshot({ style: SCREENSHOT_STYLE }).then((screenshot) => {
						states.push({ step, dom, screenshot });
					}));
			};
			// Examples simulate latency and failures with Math.random (ReUI's
			// c-autocomplete-9 fails 2% of searches): seed it like the clock, so a
			// run is the same every time on both sides (mulberry32, fixed seed).
			return page.addInitScript(() => {
				let seed = 0x5eed1234;
				// react-dom draws two numbers at load for its internal key suffixes
				// (`__reactFiber$…`); they would shift the example's sequence by two
				// on the React side only (ReUI's c-data-grid-27 rows' random
				// balances). React's own draws take the native generator; only the
				// direct caller counts (an example's useState initializer runs
				// with react-dom frames further down the stack).
				const native = Math.random;
				// The reference runs under StrictMode, whose dev double invocation
				// (a state initializer or updater called again, its result thrown
				// away) draws numbers the port never does (ReUI's c-data-grid-28
				// rows fetched in a setData updater). React reports that window
				// to a devtools hook, so a minimal one routes those draws to the
				// native generator too. Unused on the qrp side.
				const strict = { on: false };
				if (!window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
					window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
						supportsFiber: true,
						renderers: new Map(),
						inject: () => 1,
						checkDCE: () => {},
						onCommitFiberRoot: () => {},
						onCommitFiberUnmount: () => {},
						onPostCommitFiberRoot: () => {},
						setStrictMode: (_id, on) => {
							strict.on = Boolean(on);
						}
					};
				}
				Math.random = () => {
					if (strict.on || /react-dom/.test((new Error().stack || "").split("\n")[2] || "")) {
						return native();
					}
					seed = (seed + 0x6d2b79f5) | 0;
					let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
					t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
					return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
				};
			})
				.then(() => page.clock.setFixedTime(FIXED_TIME))
				.then(() => page.goto(`${baseUrl}/?example=${encodeURIComponent(name)}`))
				.then(() => page.waitForSelector("body[data-ready]", { timeout: READY_TIMEOUT }))
				// Base UI preloads avatar images off-document (`new Image()`), which
				// settle() can't see: wait for the network to go quiet once.
				.then(() => page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => null))
				.then(() => capture(null))
				.then(() => steps.reduce((previous, step) => {
					return previous
						.then(() => perform(page, step))
						.then(() => (step.capture === false ? null : capture(step)));
				}, Promise.resolve()))
				.catch((error) => {
					errors.push(`harness: ${error.message.split("\n")[0]}`);
				})
				.then(() => page.close())
				.then(() => ({ name, errors, states }));
		});
	}
};

export default browser;
