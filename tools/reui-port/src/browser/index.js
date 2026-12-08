import { chromium } from "playwright";
import { snapshotDom, DEFAULT_OPTIONS } from "../normalize/index.js";
import remoteImages from "../remote-images/index.js";

// Fixed clock and viewport so dates, "now" markers and layout match on both sides.
const FIXED_TIME = new Date("2026-01-15T10:00:00Z");
const VIEWPORT = { width: 1280, height: 900 };
const READY_TIMEOUT = 15000;
// A modal's backdrop is stock styling that covers the whole page: radix-vega's
// default is bg-black/10 + backdrop-blur-xs, new-york's bg-black/50, so every
// pixel behind an open Dialog differed (c-event-calendar-3: 84%). Its
// presence is still compared in the DOM; for the screenshot only those stock
// defaults are made see-through, so what the example renders behind them is
// compared instead. The selectors need the default class: an overlay whose
// example overrides the background (cn drops the default) is shot as drawn.
// vaul's Drawer overlay is the same stock backdrop (c-drawer-1: 26%).
const STOCK_OVERLAY_SLOTS = ["dialog-overlay", "alert-dialog-overlay", "sheet-overlay", "drawer-overlay"];
const STOCK_OVERLAY = STOCK_OVERLAY_SLOTS.flatMap((slot) => [
	`[data-slot=${slot}].bg-black\\/10`,
	`[data-slot=${slot}].bg-black\\/50`
]).join(", ");
const STOCK_OVERLAY_BLUR = STOCK_OVERLAY_SLOTS
	.map((slot) => `[data-slot=${slot}].supports-backdrop-filter\\:backdrop-blur-xs`).join(", ");
const SCREENSHOT_STYLE = `${STOCK_OVERLAY} { background: transparent !important; } ${STOCK_OVERLAY_BLUR} { backdrop-filter: none !important; }`;
// A step's capture must not depend on how loaded the machine is. Page timers
// are Playwright's clock (setFixedTime installs it), which runs them in real
// time and freezes only Date; a capture takes ~0.3s idle but seconds under
// load, so a timer the step started could fire before the capture on one
// side and after it on the other (c-sidebar-5: a refresh shows a skeleton for
// 900ms, and under load the qrp capture landed after it; c-message-scroller-5
// loads for 700ms). A setTimeout of at least HOLD_TIMER_MS started by a step
// (from its action until its capture is done) that comes due while the
// capture runs is held and run right after it: the capture shows what the
// step did, before its long timers, as an idle machine always did. Shorter
// timers (transitions, debounces) and intervals run as before, timers set at
// page load are never held, and a capture that waits for timer-driven content
// (waitForStreams) releases the hold first. A "wait" step runs unheld, so a
// scenario reaches the later state with an explicit wait.
const HOLD_TIMER_MS = 500;

/**
 * A scenario step. Selectors should use data-slot / role / text so the same
 * step works on the React and the qrp side.
 * @typedef {object} Step
 * @property {"click"|"contextmenu"|"hover"|"press"|"type"|"focus"|"drag"|"upload"|"wait"} do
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
		// A right click: opens a ContextMenu (Radix listens for the
		// `contextmenu` event, which a ContextMenu key press does not send).
		case "contextmenu": return target.click({ button: "right" });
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
		// Everything waited for below is driven by timers: let any the step
		// started run (see HOLD_TIMER_MS).
		const release = () => {
			if (window.__harnessTimers) {
				window.__harnessTimers.release();
			}
		};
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
			release();
			window.__streamWatch = null;
			return false;
		}
		if (!document.querySelector("[data-slot=code-block]") && !running && !busyLog && !status) {
			return true;
		}
		release();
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
			// An Embla carousel glides with an inline transform on its track
			// (rAF-driven, not a scroll offset): a step's capture landed mid-glide
			// at a different point each run (c-carousel-2: 2-4% of pixels), so
			// the track's transform counts as an offset too.
			const offsets = () => Array.from(document.querySelectorAll("*"))
				.filter((node) => node.scrollTop || node.scrollLeft)
				.map((node) => `${node.scrollTop},${node.scrollLeft}`).join("|") + `|${window.scrollY}|` +
				Array.from(document.querySelectorAll("[data-slot=carousel-content] > *")).map((node) => node.style.transform).join("|");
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
			const timers = (action) => page.evaluate((name) => window.__harnessTimers[name](), action);
			const capture = (step) => {
				// Settle first too: rows can arrive while settling (a spinner's
				// removal ends its animation) and only then request their images.
				return timers("hold").then(() => settle(page)).then(imagesIdle).then(() => settle(page))
					.then(() => page.evaluate(snapshotDom, DEFAULT_OPTIONS))
					.then((dom) => page.screenshot({ style: SCREENSHOT_STYLE }).then((screenshot) => {
						states.push({ step, dom, screenshot });
					}))
					.then(() => timers("release"));
			};
			// Examples simulate latency and failures with Math.random (ReUI's
			// c-autocomplete-9 fails 2% of searches): seed it like the clock, so a
			// run is the same every time on both sides (mulberry32, fixed seed).
			return page.addInitScript((holdMs) => {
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
				// The step timer hold (see HOLD_TIMER_MS): `arm` when a step
				// starts, `hold` when its capture starts, `release` when done.
				// Page timers are Playwright's fake clock (setFixedTime installs
				// it, running in real time), which replaces window.setTimeout
				// after this script runs; so the hold wraps the clock's own
				// addTimer/clearTimer, on first use. Without the clock (a
				// Playwright change) there is nothing to hold and steps run as
				// before.
				const hold = { armed: false, on: false, due: [], cleared: new Set(), patched: false };
				const patch = () => {
					const controller = window.__pwClock && window.__pwClock.controller;
					if (hold.patched || !controller) {
						return;
					}
					hold.patched = true;
					const addTimer = controller.addTimer.bind(controller);
					const clearTimer = controller.clearTimer.bind(controller);
					controller.addTimer = (options) => {
						if (!hold.armed || options.type !== "Timeout" || typeof options.func !== "function" || !(Number(options.delay) >= holdMs)) {
							return addTimer(options);
						}
						const entry = { id: 0, run: () => options.func(...(options.args || [])) };
						entry.id = addTimer({ ...options, args: [], func: () => (hold.on ? hold.due.push(entry) : entry.run()) });
						return entry.id;
					};
					controller.clearTimer = (id, type) => {
						if (hold.armed) {
							hold.cleared.add(Number(id));
						}
						return clearTimer(id, type);
					};
				};
				window.__harnessTimers = {
					arm: () => {
						patch();
						hold.armed = true;
					},
					hold: () => {
						hold.on = true;
					},
					release: () => {
						hold.armed = false;
						hold.on = false;
						// A throwing callback surfaces as the page error it would have been.
						hold.due.splice(0).filter((entry) => !hold.cleared.has(entry.id)).forEach((entry) => {
							try {
								entry.run();
							} catch (error) {
								queueMicrotask(() => {
									throw error;
								});
							}
						});
						hold.cleared.clear();
					}
				};
			}, HOLD_TIMER_MS)
				.then(() => page.clock.setFixedTime(FIXED_TIME))
				.then(() => remoteImages.stub(page))
				.then(() => page.goto(`${baseUrl}/?example=${encodeURIComponent(name)}`))
				.then(() => page.waitForSelector("body[data-ready]", { timeout: READY_TIMEOUT }))
				// Base UI preloads avatar images off-document (`new Image()`), which
				// settle() can't see: wait for the network to go quiet once.
				.then(() => page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => null))
				.then(() => capture(null))
				.then(() => steps.reduce((previous, step) => {
					return previous
						.then(() => timers("arm"))
						.then(() => perform(page, step))
						.then(() => (step.capture === false ? timers("release") : capture(step)));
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
