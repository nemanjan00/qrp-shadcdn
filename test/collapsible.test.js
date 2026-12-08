import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, mount, state } from "../index.js";
import { Button, Collapsible, CollapsibleTrigger, CollapsibleContent } from "../index.js";

const host = (render) => {
	const node = document.createElement("div");
	document.body.append(node);
	mount(node, render);
	return node;
};

test("CollapsibleTrigger adopts a single element child", () => {
	const node = host(() => Collapsible(CollapsibleTrigger(Button("Toggle")), CollapsibleContent("Body")));
	const trigger = node.querySelector("[data-qs-role=collapsible-trigger]");

	assert.equal(trigger.getAttribute("data-slot"), "button");
	assert.equal(trigger.getAttribute("aria-expanded"), "false");
	trigger.click();
	assert.equal(trigger.getAttribute("aria-expanded"), "true");
});

test("CollapsibleTrigger asChild gives the adopted child the trigger slot", () => {
	const node = host(() => Collapsible(CollapsibleTrigger({ asChild: true }, Button("Toggle")), CollapsibleContent("Body")));
	const trigger = node.querySelector("[data-qs-role=collapsible-trigger]");

	assert.equal(trigger.tagName, "BUTTON");
	assert.equal(trigger.getAttribute("data-slot"), "collapsible-trigger");
});

test("CollapsibleTrigger with `as` wraps a single child in that tag", () => {
	const s = state({ open: false });
	const node = host(() => Collapsible({ bind: [s, "open"] },
		CollapsibleTrigger({ as: "button", class: "flex w-full" }, el("header", "Title")),
		CollapsibleContent("Body")));
	const trigger = node.querySelector("[data-slot=collapsible-trigger]");

	assert.equal(trigger.tagName, "BUTTON");
	assert.equal(trigger.getAttribute("type"), "button");
	assert.equal(trigger.className, "flex w-full");
	assert.equal(trigger.firstElementChild.tagName, "HEADER");
	trigger.click();
	assert.equal(s.open, true);
});
