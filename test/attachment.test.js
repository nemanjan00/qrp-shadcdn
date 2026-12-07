import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { state, el } from "../index.js";
import { Attachment, AttachmentAction, AttachmentActions, AttachmentContent, AttachmentDescription, AttachmentGroup, AttachmentMedia, AttachmentTitle, AttachmentTrigger, Spinner } from "../index.js";

test("Attachment defaults to a done, default-size, horizontal chip", () => {
	const node = Attachment(AttachmentMedia(Spinner()), AttachmentContent(AttachmentTitle("a.pdf"), AttachmentDescription("1 MB")));

	assert.equal(node.getAttribute("data-slot"), "attachment");
	assert.equal(node.getAttribute("data-state"), "done");
	assert.equal(node.getAttribute("data-size"), "default");
	assert.equal(node.getAttribute("data-orientation"), "horizontal");
	assert.ok(node.className.includes("min-w-40"));
	assert.equal(node.querySelector("[data-slot=attachment-media]").getAttribute("data-variant"), "icon");
	assert.equal(node.querySelector("[data-slot=attachment-title]").tagName, "SPAN");
	assert.equal(node.querySelector("[data-slot=attachment-description]").textContent, "1 MB");
	assert.equal(node.querySelector("[data-slot=spinner]").getAttribute("aria-hidden"), null, "a labelled status spinner stays visible to AT");
});

test("Attachment takes size, orientation and a reactive state", () => {
	const s = state({ phase: "uploading" });
	const node = Attachment({ state: () => s.phase, size: "xs", orientation: "vertical", class: "w-full" });

	assert.equal(node.getAttribute("data-state"), "uploading");
	assert.equal(node.getAttribute("data-size"), "xs");
	assert.equal(node.getAttribute("data-orientation"), "vertical");
	assert.ok(node.className.includes("w-full"));
	assert.ok(!node.className.includes("w-24"), "the caller's width wins");
	s.phase = "error";
	assert.equal(node.getAttribute("data-state"), "error");
});

test("AttachmentAction is a ghost icon-xs Button with its own slot", () => {
	const clicks = [];
	const action = AttachmentAction({ "aria-label": "Remove", onclick: () => clicks.push(1) }, "x");
	const big = AttachmentAction({ size: "icon-sm", variant: "secondary" });

	assert.equal(action.tagName, "BUTTON");
	assert.equal(action.getAttribute("type"), "button");
	assert.equal(action.getAttribute("data-slot"), "attachment-action");
	assert.equal(action.getAttribute("data-variant"), "ghost");
	assert.equal(action.getAttribute("data-size"), "icon-xs");
	assert.equal(big.getAttribute("data-size"), "icon-sm");
	assert.equal(big.getAttribute("data-variant"), "secondary");
	action.click();
	assert.deepEqual(clicks, [1]);
	assert.equal(AttachmentActions(action).getAttribute("data-slot"), "attachment-actions");
});

test("AttachmentTrigger is a full-card button, type=button unless swapped", () => {
	const trigger = AttachmentTrigger({ "aria-label": "Open" });
	const link = AttachmentTrigger({ as: "a", href: "#" });
	const submit = AttachmentTrigger({ type: "submit" });

	assert.equal(trigger.getAttribute("type"), "button");
	assert.equal(trigger.getAttribute("data-slot"), "attachment-trigger");
	assert.ok(trigger.className.includes("absolute inset-0 z-10"));
	assert.equal(link.tagName, "A");
	assert.equal(link.hasAttribute("type"), false);
	assert.equal(submit.getAttribute("type"), "submit");
});

test("AttachmentGroup and image media", () => {
	const group = AttachmentGroup({ role: "group" }, Attachment(AttachmentMedia({ variant: "image" }, el("img", { alt: "" }))));

	assert.equal(group.getAttribute("data-slot"), "attachment-group");
	assert.equal(group.querySelector("[data-slot=attachment-media]").getAttribute("data-variant"), "image");
	assert.ok(group.className.includes("overflow-x-auto"));
});
