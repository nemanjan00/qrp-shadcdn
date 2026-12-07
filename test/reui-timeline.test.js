import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { Timeline, TimelineItem, TimelineHeader, TimelineTitle, TimelineDate, TimelineIndicator, TimelineSeparator, TimelineContent } from "../reui/index.js";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

const build = (props) => Timeline(props, ...[1, 2, 3].map((step) => TimelineItem({ step },
	TimelineHeader(TimelineDate(`Step ${step}`), TimelineTitle(`Title ${step}`)),
	TimelineIndicator(),
	TimelineSeparator(),
	TimelineContent("Body"))));

const completed = (node) => Array.from(node.querySelectorAll("[data-slot=timeline-item]"))
	.map((item) => item.getAttribute("data-completed"));

test("Timeline marks items up to the default step completed", async() => {
	const node = build({ defaultValue: 2 });

	document.body.append(node);
	await tick();
	assert.equal(node.getAttribute("data-orientation"), "vertical");
	assert.deepEqual(completed(node), ["true", "true", null]);
	assert.equal(node.querySelector("[data-slot=timeline-indicator]").getAttribute("aria-hidden"), "true");
	assert.equal(node.querySelector("[data-slot=timeline-date]").tagName, "TIME");
	assert.equal(node.querySelector("[data-slot=timeline-title]").tagName, "H3");
	node.remove();
});

test("Timeline follows a [state, key] value and takes horizontal orientation", async() => {
	const s = state({ step: 1 });
	const node = build({ value: [s, "step"], orientation: "horizontal" });

	document.body.append(node);
	await tick();
	assert.equal(node.getAttribute("data-orientation"), "horizontal");
	assert.deepEqual(completed(node), ["true", null, null]);
	s.step = 3;
	assert.deepEqual(completed(node), ["true", "true", "true"]);
	s.step = 0;
	assert.deepEqual(completed(node), [null, null, null]);
	node.remove();
});

test("a caller's translate on the separator replaces the default one under the same variant", () => {
	const node = TimelineSeparator({ class: "group-data-[orientation=vertical]/timeline:translate-y-7" });
	const translates = node.className.split(" ").filter((cls) => cls.includes("translate-y"));

	assert.deepEqual(translates, ["group-data-[orientation=horizontal]/timeline:-translate-y-1/2", "group-data-[orientation=vertical]/timeline:translate-y-7"]);
	assert.equal(node.getAttribute("aria-hidden"), "true");
});
