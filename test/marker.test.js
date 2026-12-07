import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state } from "../index.js";
import { Marker, MarkerIcon, MarkerContent, markerVariants } from "../index.js";

test("Marker renders a default row with its slots", () => {
	const node = Marker(MarkerIcon("i"), MarkerContent("Searched 214 files"));

	assert.equal(node.tagName, "DIV");
	assert.equal(node.getAttribute("data-slot"), "marker");
	assert.equal(node.getAttribute("data-variant"), "default");
	assert.ok(node.className.includes("group/marker"));
	assert.equal(node.children[0].getAttribute("data-slot"), "marker-icon");
	assert.equal(node.children[0].getAttribute("aria-hidden"), "true");
	assert.equal(node.children[1].getAttribute("data-slot"), "marker-content");
	assert.equal(node.children[1].textContent, "Searched 214 files");
});

test("Marker variants add the separator rules and the border", () => {
	const separator = Marker({ variant: "separator" }, MarkerContent("Tuesday"));
	const border = Marker({ variant: "border" });

	assert.equal(separator.getAttribute("data-variant"), "separator");
	assert.ok(separator.className.includes("before:h-px"));
	assert.ok(separator.className.includes("after:bg-border"));
	assert.equal(border.getAttribute("data-variant"), "border");
	assert.ok(border.className.includes("border-b"));
	assert.ok(markerVariants({ variant: "border" }).includes("pb-2"));
});

test("Marker follows a reactive variant", () => {
	const s = state({ variant: "default" });
	const node = Marker({ variant: () => s.variant });

	assert.ok(!node.className.includes("before:h-px"));
	s.variant = "separator";
	assert.ok(node.className.includes("before:h-px"));
});

test("Marker becomes the control with `as`", () => {
	const clicks = [];
	const button = Marker({ as: "button", type: "button", onclick: () => clicks.push(1) }, MarkerContent("Revert"));
	const link = Marker({ as: "a", href: "#run" }, MarkerContent("Open run"));

	assert.equal(button.tagName, "BUTTON");
	assert.equal(button.getAttribute("data-slot"), "marker");
	button.click();
	assert.deepEqual(clicks, [1]);
	assert.equal(link.tagName, "A");
	assert.equal(link.getAttribute("href"), "#run");
});
