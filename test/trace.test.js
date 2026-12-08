import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { mount, state } from "../index.js";
import {
	Trace, TraceLine, TraceIcon, TraceTitle, TraceDescription,
	TraceCollapsible, TraceCollapsibleTrigger, TraceCollapsibleContent
} from "../index.js";

const host = (render) => {
	const node = document.createElement("div");
	document.body.append(node);
	mount(node, render);
	return node;
};

test("TraceLine carries its status, as a value or a thunk", () => {
	const s = state({ status: "running" });
	const node = Trace(
		TraceLine({ status: "error" }, TraceIcon(), TraceTitle("Failed"), TraceDescription("2s")),
		TraceLine({ status: () => s.status }, TraceTitle("Working")));
	const lines = node.querySelectorAll("[data-slot=trace-line]");

	assert.equal(node.getAttribute("data-slot"), "trace");
	assert.equal(lines[0].getAttribute("data-status"), "error");
	assert.equal(lines[0].querySelector("[data-slot=trace-icon]").getAttribute("aria-hidden"), "true");
	assert.equal(lines[1].getAttribute("data-status"), "running");
	s.status = undefined;
	assert.equal(lines[1].hasAttribute("data-status"), false);
});

test("TraceCollapsible toggles from its trigger and wires aria", () => {
	const node = host(() => TraceCollapsible(
		TraceCollapsibleTrigger(TraceLine(TraceTitle("Edited a file"))),
		TraceCollapsibleContent("diff")));
	const trigger = node.querySelector("[data-slot=trace-collapsible-trigger]");
	const content = node.querySelector("[data-slot=trace-collapsible-content]");

	assert.equal(trigger.tagName, "BUTTON");
	assert.equal(trigger.getAttribute("aria-expanded"), "false");
	assert.equal(content.hidden, true);
	assert.equal(trigger.getAttribute("aria-controls"), content.id);
	assert.ok(trigger.querySelector("svg"), "the trigger appends a chevron");

	trigger.click();
	assert.equal(trigger.getAttribute("aria-expanded"), "true");
	assert.equal(content.hidden, false);
	assert.equal(content.querySelector("[data-slot=trace-collapsible-content-inner]").textContent, "diff");
});

test("a controlled TraceCollapsible follows [state, key] and reports changes", () => {
	const s = state({ open: true });
	const seen = [];
	const node = host(() => TraceCollapsible({ open: [s, "open"], onOpenChange: (open) => seen.push(open) },
		TraceCollapsibleTrigger(TraceLine(TraceTitle("Step"))),
		TraceCollapsibleContent("detail")));
	const trigger = node.querySelector("[data-slot=trace-collapsible-trigger]");

	assert.equal(trigger.getAttribute("aria-expanded"), "true");
	trigger.click();
	assert.equal(s.open, false);
	assert.deepEqual(seen, [false]);
	s.open = true;
	assert.equal(trigger.getAttribute("aria-expanded"), "true");
});

test("folding a step resets the uncontrolled steps nested in it, unless forceMount", () => {
	const build = (contentProps) => host(() => TraceCollapsible({ defaultOpen: true },
		TraceCollapsibleTrigger(TraceLine(TraceTitle("Outer"))),
		TraceCollapsibleContent(contentProps, TraceCollapsible(
			TraceCollapsibleTrigger(TraceLine(TraceTitle("Inner"))),
			TraceCollapsibleContent("detail")))));
	const check = (contentProps, expected) => {
		const node = build(contentProps);
		const [outer, inner] = node.querySelectorAll("[data-slot=trace-collapsible-trigger]");

		inner.click();
		assert.equal(inner.getAttribute("aria-expanded"), "true");
		outer.click();
		outer.click();
		assert.equal(inner.getAttribute("aria-expanded"), expected);
	};

	check({}, "false");
	check({ forceMount: true }, "true");
});
