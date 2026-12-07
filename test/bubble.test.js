import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from "../index.js";

test("Bubble defaults to the primary variant on the start side", () => {
	const node = Bubble(BubbleContent("hi"));

	assert.equal(node.getAttribute("data-slot"), "bubble");
	assert.equal(node.getAttribute("data-variant"), "default");
	assert.equal(node.getAttribute("data-align"), "start");
	assert.ok(node.className.includes("*:data-[slot=bubble-content]:bg-primary"));
	assert.equal(node.firstChild.getAttribute("data-slot"), "bubble-content");
	assert.equal(node.firstChild.tagName, "DIV");
});

test("Bubble takes variant, align and a caller width over the 80% cap", () => {
	const node = Bubble({ variant: "outline", align: "end", class: "max-w-full" });

	assert.equal(node.getAttribute("data-variant"), "outline");
	assert.equal(node.getAttribute("data-align"), "end");
	assert.ok(node.className.includes("max-w-full"));
	assert.ok(!node.className.includes("max-w-[80%]"));
});

test("Bubble follows a reactive variant", () => {
	const s = state({ tone: "muted" });
	const node = Bubble({ variant: () => s.tone });

	assert.ok(node.className.includes("*:data-[slot=bubble-content]:bg-muted"));
	s.tone = "destructive";
	assert.ok(node.className.includes("*:data-[slot=bubble-content]:bg-destructive/10"));
});

test("BubbleContent becomes the control with `as`", () => {
	const picked = [];
	const button = BubbleContent({ as: "button", type: "button", onclick: () => picked.push("retry") }, "Retry");
	const link = BubbleContent({ as: "a", href: "#log" }, "Log");

	assert.equal(button.tagName, "BUTTON");
	assert.equal(button.getAttribute("data-slot"), "bubble-content");
	button.click();
	assert.deepEqual(picked, ["retry"]);
	assert.equal(link.tagName, "A");
	assert.equal(link.getAttribute("href"), "#log");
});

test("BubbleReactions sits bottom-end by default; side and align move it", () => {
	const pill = BubbleReactions("👍");
	const top = BubbleReactions({ side: "top", align: "start" });

	assert.equal(pill.getAttribute("data-side"), "bottom");
	assert.equal(pill.getAttribute("data-align"), "end");
	assert.ok(pill.className.includes("translate-y-3/4") && pill.className.includes("right-3"));
	assert.equal(top.getAttribute("data-side"), "top");
	assert.ok(top.className.includes("-translate-y-3/4") && top.className.includes("left-3"));
	assert.equal(BubbleGroup().getAttribute("data-slot"), "bubble-group");
});
