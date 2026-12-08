import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { el, mount } from "../index.js";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "../index.js";

const host = (render) => {
	const node = document.createElement("div");
	document.body.append(node);
	mount(node, render);
	return node;
};

test("Collapsible asChild makes its single element child the root", () => {
	const node = host(() => Collapsible({ asChild: true, defaultOpen: true, class: "group/collapsible" },
		el("li", { class: "relative" }, CollapsibleTrigger(el("button", "Toggle")), CollapsibleContent("Body"))));
	const root = node.querySelector("[data-slot=collapsible]");

	assert.equal(root.tagName, "LI");
	assert.ok(root.parentNode === node);
	assert.equal(root.getAttribute("data-state"), "open");
	assert.ok(root.classList.contains("relative") && root.classList.contains("group/collapsible"));
	root.querySelector("button").click();
	assert.equal(root.getAttribute("data-state"), "closed");
});
