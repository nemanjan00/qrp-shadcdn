import { chromium } from "playwright";
import { snapshotDom, DEFAULT_OPTIONS } from "../normalize/index.js";

// Fixed clock and viewport so dates, "now" markers and layout match on both sides.
const FIXED_TIME = new Date("2026-01-15T10:00:00Z");
const VIEWPORT = { width: 1280, height: 900 };
const READY_TIMEOUT = 15000;

/**
 * A scenario step. Selectors should use data-slot / role / text so the same
 * step works on the React and the qrp side.
 * @typedef {object} Step
 * @property {"click"|"hover"|"press"|"type"|"focus"|"drag"} do
 * @property {string} [selector]
 * @property {string} [key]  for "press"
 * @property {string} [text]  for "type"
 * @property {string} [to]  target selector for "drag"
 */

const perform = (page, step) => {
	const target = step.selector ? page.locator(step.selector).first() : null;
	switch (step.do) {
		case "click": return target.click();
		case "hover": return target.hover();
		case "focus": return target.focus();
		case "type": return target.pressSequentially(step.text);
		case "press": return target ? target.press(step.key) : page.keyboard.press(step.key);
		case "drag": return target.dragTo(page.locator(step.to).first());
		default: return Promise.reject(new Error(`unknown step: ${step.do}`));
	}
};

// Let transitions and portals settle: two frames plus any running animations.
const settle = (page) => {
	return page.evaluate(() => new Promise((resolve) => {
		requestAnimationFrame(() => requestAnimationFrame(() => {
			Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => null))).then(resolve);
		}));
	}));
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
			const capture = (step) => {
				return settle(page)
					.then(() => page.evaluate(snapshotDom, DEFAULT_OPTIONS))
					.then((dom) => page.screenshot().then((screenshot) => {
						states.push({ step, dom, screenshot });
					}));
			};
			return page.clock.setFixedTime(FIXED_TIME)
				.then(() => page.goto(`${baseUrl}/?example=${encodeURIComponent(name)}`))
				.then(() => page.waitForSelector("body[data-ready]", { timeout: READY_TIMEOUT }))
				.then(() => capture(null))
				.then(() => steps.reduce((previous, step) => {
					return previous
						.then(() => perform(page, step))
						.then(() => capture(step));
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
