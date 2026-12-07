import "./setup.js";
import test from "node:test";
import assert from "node:assert/strict";
import { Frame, FramePanel, FrameHeader, FrameTitle, FrameDescription, FrameFooter, frameVariants } from "../reui/index.js";

test("Frame wraps panels, header and footer with their slots and tags", () => {
	const node = Frame(FrameHeader(FrameTitle("T"), FrameDescription("D")), FramePanel("body"), FrameFooter("f"));

	assert.equal(node.dataset.slot, "frame");
	assert.equal(node.getAttribute("data-spacing"), null, "data-spacing only when spacing is given");
	assert.deepEqual(Array.from(node.children).map((child) => [child.tagName, child.dataset.slot]), [
		["HEADER", "frame-panel-header"], ["DIV", "frame-panel"], ["FOOTER", "frame-panel-footer"]
	]);
	assert.ok(node.className.includes("border-[var(--frame-border-color)]"));
});

test("Frame spacing, stacked and dense pick their classes", () => {
	const node = Frame({ spacing: "sm", stacked: true, dense: true });

	assert.equal(node.getAttribute("data-spacing"), "sm");
	assert.ok(node.className.includes("[--frame-panel-px-base:--spacing(3)]"));
	assert.ok(node.className.includes("*:[[data-slot=frame-panel]+[data-slot=frame-panel]]:border-t-0"));
	assert.ok(!node.className.includes("data-[spacing=sm]:"));
	assert.ok(node.classList.contains("p-0"));
});

test("a later arbitrary custom property replaces the earlier one", () => {
	const dense = frameVariants({ dense: true });
	const custom = Frame({ class: "[--frame-radius:var(--radius-sm)]" });

	assert.ok(!dense.includes("[--frame-panel-radius:calc(var(--frame-radius)-var(--frame-px)-1px)]"));
	assert.ok(dense.includes("[--frame-panel-radius:var(--frame-radius)]"));
	assert.ok(custom.classList.contains("[--frame-radius:var(--radius-sm)]"));
	assert.ok(!custom.classList.contains("[--frame-radius:var(--radius-xl)]"));
});

test("FramePanel grows unless fit", () => {
	assert.ok(FramePanel().classList.contains("grow"));
	assert.ok(!FramePanel({ fit: true }).classList.contains("grow"));
});
