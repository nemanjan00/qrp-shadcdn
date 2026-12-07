import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, scope } from "../index.js";
import { Scrollspy } from "../reui/index.js";

const SECTIONS = ["one", "two", "three"];

const setup = (props) => {
	const scroller = el("div", {}, ...SECTIONS.map((id) => el("section", { id }, id)));
	const seen = [];
	let nav = null;
	const owner = scope(() => {
		nav = Scrollspy(Object.assign({ target: () => scroller, onUpdate: (id) => seen.push(id), smooth: false }, props),
			...SECTIONS.map((id) => el("button", { "data-scrollspy-anchor": id }, id)));
	});

	document.body.append(nav, scroller);

	// happy-dom has no layout: give each section a top and the scroller a size.
	SECTIONS.forEach((id, index) => {
		Object.defineProperty(document.getElementById(id), "offsetTop", { value: index * 100 });
	});
	Object.defineProperty(scroller, "clientHeight", { value: 100 });
	Object.defineProperty(scroller, "scrollHeight", { value: 1000 });

	const cleanup = () => {
		owner.dispose();
		nav.remove();
		scroller.remove();
	};

	return { nav, scroller, seen, cleanup };
};

const active = (nav) => Array.from(nav.querySelectorAll("[data-active=true]")).map((node) => node.textContent);

test("clicking an anchor scrolls the target to its section and marks it active", () => {
	const { nav, scroller, seen, cleanup } = setup({ offset: 10, history: false });
	const calls = [];

	scroller.scrollTo = (options) => calls.push(options);
	nav.querySelectorAll("button")[2].click();
	assert.deepEqual(calls, [{ top: 190, left: 0, behavior: "auto" }]);
	assert.deepEqual(active(nav), ["three"]);
	assert.deepEqual(seen, ["three"]);
	cleanup();
});

test("scrolling the target activates the section closest above the top and syncs the hash", () => {
	const { nav, scroller, cleanup } = setup({});

	scroller.scrollTop = 120;
	scroller.dispatchEvent(new Event("scroll"));
	assert.deepEqual(active(nav), ["two"]);
	assert.equal(window.location.hash, "#two");

	scroller.scrollTop = 900;
	scroller.dispatchEvent(new Event("scroll"));
	assert.deepEqual(active(nav), ["three"], "at the bottom the last anchor wins");
	cleanup();
});

test("a scroll outside the target is ignored", () => {
	const { nav, seen, cleanup } = setup({ history: false });

	document.body.dispatchEvent(new Event("scroll"));
	assert.deepEqual(seen, []);
	assert.deepEqual(active(nav), []);
	cleanup();
});
