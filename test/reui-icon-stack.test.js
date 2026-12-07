import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el } from "../index.js";
import { IconStack } from "../reui/index.js";

test("IconStack draws three layers and centres its children on the front card", () => {
	const node = IconStack({ class: "text-primary h-24 w-22", "aria-hidden": "true" }, el("span", { class: "glyph" }));
	const groups = node.querySelectorAll("svg > g");

	assert.equal(node.getAttribute("data-slot"), "icon-stack");
	assert.equal(groups.length, 3);
	assert.deepEqual(Array.from(groups).map((group) => group.getAttribute("opacity")), ["0.4", "0.6", "0.8"]);
	assert.equal(groups[2].getAttribute("transform"), "translate(27.32 12.08)");
	assert.equal(node.querySelectorAll("[data-slot=icon-stack-layer]").length, 6);
	assert.ok(node.querySelector("[data-slot=icon-stack-content] > .glyph"));
	assert.ok(node.className.includes("text-primary"));
	assert.ok(!node.className.includes("text-foreground"), "caller's text colour wins");
	assert.ok(node.className.includes("h-24"));
	assert.ok(!node.className.includes("h-20"));
});

test("IconStack has no content node without children and merges style over the position vars", () => {
	const node = IconStack({ style: { "--icon-stack-content-x": "50%" } });

	assert.equal(node.querySelector("[data-slot=icon-stack-content]"), null);
	assert.equal(node.style.getPropertyValue("--icon-stack-content-x"), "50%");
	assert.equal(node.style.getPropertyValue("--icon-stack-content-y"), "58%");
});
