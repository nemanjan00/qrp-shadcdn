import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { switchTheme } from "../utils/theme-transition.js";

const VARS = ["--qs-theme-x", "--qs-theme-y", "--qs-theme-r", "--qs-theme-duration", "--qs-theme-easing"];
const ATTR = "data-qs-theme-transition";

const root = () => document.documentElement;

const readVars = () => VARS.reduce((acc, name) => {
	acc[name] = root().style.getPropertyValue(name);
	return acc;
}, {});

/** A startViewTransition stand-in recording what <html> looked like when it was called. */
const mockTransition = () => {
	const calls = [];
	let finish;
	const finished = new Promise((resolve) => {
		finish = resolve;
	});

	document.startViewTransition = (update) => {
		const call = { vars: readVars(), attr: root().hasAttribute(ATTR), darkBefore: root().classList.contains("dark") };
		const updateCallbackDone = Promise.resolve().then(() => update());

		call.darkAfter = root().classList.contains("dark");
		calls.push(call);

		return { finished, updateCallbackDone, ready: Promise.resolve(), skipTransition: () => finish() };
	};

	return { calls, finish: () => finish() };
};

const withMedia = (matching, run) => {
	const original = window.matchMedia;

	window.matchMedia = (query) => ({ matches: matching.includes(query), media: query, addEventListener: () => {}, removeEventListener: () => {} });

	return Promise.resolve().then(run).finally(() => {
		window.matchMedia = original;
	});
};

const reset = () => {
	delete document.startViewTransition;
	root().classList.remove("dark");
	root().removeAttribute(ATTR);
	VARS.forEach((name) => root().style.removeProperty(name));
};

test("without startViewTransition the theme switches at once", () => {
	reset();

	const result = switchTheme("dark");

	assert.equal(root().classList.contains("dark"), true, "applied synchronously");
	assert.equal(root().hasAttribute(ATTR), false);
	assert.equal(readVars()["--qs-theme-x"], "");

	return result;
});

test("a function theme runs at once without startViewTransition", () => {
	reset();

	let ran = 0;

	return switchTheme(() => {
		ran += 1;
	}).then(() => assert.equal(ran, 1));
});

test("vars and scope attribute are set before the transition starts and removed after", () => {
	reset();

	const mock = mockTransition();
	const button = document.createElement("button");

	button.getBoundingClientRect = () => ({ left: 100, top: 20, width: 40, height: 20, right: 140, bottom: 40 });
	document.body.append(button);

	const done = switchTheme("dark", { origin: button, duration: 600, easing: "linear", settle: 0 });

	return new Promise((resolve) => setTimeout(resolve, 0)).then(() => {
		assert.equal(mock.calls.length, 1);

		const call = mock.calls[0];
		const width = window.innerWidth;
		const height = window.innerHeight;
		const radius = Math.hypot(Math.max(120, width - 120), Math.max(30, height - 30));

		assert.equal(call.attr, true, "scope attribute set before start");
		assert.equal(call.vars["--qs-theme-x"], "120px");
		assert.equal(call.vars["--qs-theme-y"], "30px");
		assert.equal(call.vars["--qs-theme-r"], `${radius}px`);
		assert.equal(call.vars["--qs-theme-duration"], "600ms");
		assert.equal(call.vars["--qs-theme-easing"], "linear");
		assert.equal(call.darkBefore, false);
		assert.equal(root().classList.contains("dark"), true, "applied inside the transition");
		assert.equal(root().hasAttribute(ATTR), true, "still scoped while the reveal runs");

		mock.finish();

		return done;
	}).then(() => {
		assert.equal(root().hasAttribute(ATTR), false, "scope attribute removed");
		VARS.forEach((name) => assert.equal(root().style.getPropertyValue(name), "", `${name} removed`));
		button.remove();
	});
});

test("an origin point and a rejected finished promise still clean up", () => {
	reset();

	document.startViewTransition = (update) => {
		update();
		return { finished: Promise.reject(new Error("skipped")), updateCallbackDone: Promise.resolve(), ready: Promise.resolve() };
	};

	return switchTheme("dark", { origin: { x: 5, y: 7 }, settle: 0 }).then(() => {
		assert.equal(root().classList.contains("dark"), true);
		assert.equal(root().hasAttribute(ATTR), false);
		assert.equal(readVars()["--qs-theme-x"], "");
	});
});

test("prefers-reduced-motion switches instantly", () => withMedia(["(prefers-reduced-motion: reduce)"], () => {
	reset();

	const mock = mockTransition();

	switchTheme("dark", { settle: 0 });

	assert.equal(mock.calls.length, 0, "no view transition");
	assert.equal(root().classList.contains("dark"), true);
	assert.equal(root().hasAttribute(ATTR), false);
}));

test("no reveal when the resolved theme does not change", () => withMedia(["(prefers-color-scheme: dark)"], () => {
	reset();
	root().classList.add("dark");

	const mock = mockTransition();
	let ran = 0;

	return Promise.all([
		switchTheme("system", { settle: 0 }),
		switchTheme("dark", { settle: 0 }),
		switchTheme(() => {
			ran += 1;
		}, { changed: false })
	]).then(() => {
		assert.equal(mock.calls.length, 0);
		assert.equal(ran, 1, "the apply function still runs");
		assert.equal(root().classList.contains("dark"), true);
	});
}));

test("system resolves through prefers-color-scheme", () => withMedia([], () => {
	reset();
	root().classList.add("dark");

	return switchTheme("system").then(() => assert.equal(root().classList.contains("dark"), false));
}));
